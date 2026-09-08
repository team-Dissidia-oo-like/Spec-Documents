---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/EditMenuManager.cs
---

# EditMenuManager

## 概要
- Edit画面の中枢クラス。`EditMenuType`(MissionSelect/DifficultySelect/Home/CharacterSelect/EnemyInformation の5画面)の切り替えと、各画面の要素リスト構築(`InitializeXxx`)・確定時の遷移ロジック(`OnXxxConfirmed`)を一手に引き受ける。
- 各画面の要素は`IEditMenuElement`実装(`MissionSelectElement`/`DifficultySelectElement`/`HomeElement`/`CharacterSelectElement`/`EnemyInformationElement`、いずれもこのクラス外で定義)のリストとして`ReadOnlyReactiveProperty<List<T>>`で公開され、View/ViewModel側が購読して描画する。
- 戻る操作は`Stack<CursorSetupData>`(`_cache`)に積んだ`CursorSetupData`をポップして復元する方式(`Backup`/`OnBack`, `EditMenuManager.cs:132-136`)。
- Edit→Battleのシーン遷移トリガーもこのクラスが持つ(`OnHomeConfirmed`のSubmitケース、`EditMenuManager.cs:278-282`)。元はエントリポイントクラス`EditInitializer`側にあったが、責務分離の観点からレビュー指摘を受けてこちらへ移設された(ticket-78、PR #119、commit `2ffd0ca`)。移設後の`EditInitializer`は何もしない空実装になり、`ticket-152`で削除された。

## 主なフィールド
- `_editMemberManager`([EditMemberManager](EditMemberManager.md))/`_characterDatabase`(CharacterDatabase)/`_battleSetupData`(BattleSetupData) — コンストラクタでDI注入される協働クラス。
- `_currentMission`(MissionDataAsset) — `OnMissionSelectConfirmed`で選択されたミッションを保持し、以後の難易度・エネミー抽選・Submit時のシーン名解決に使う。
- `_selectedIndex`(int) — Home画面でどのCharacterFrame/EnemyFrameを選んでCharacterSelect/EnemyInformationへ潜ったかを覚えておくための一時変数。
- `_cache`(`Stack<CursorSetupData>`) — Backスタック。`Backup`で積み、`OnBack`でポップして`_setupData`に戻す。
- `_setupData`(`ReactiveProperty<CursorSetupData>`, 公開名`SetupData`) — 現在の画面コンテキスト(MenuType/InitialIndex/MaxIndex/BackIndex)。[EditCursorSystem](EditCursorSystem.md)がこれを購読してカーソルを初期化する。
- `_missionSelectElements`/`_difficultySelectElements`/`_homeElements`/`_characterSelectElements`/`_enemyInformationElements` — 各画面の要素リスト。画面が再構築されるたびに丸ごと差し替わる。
- `_selectedPlayers`(`ReactiveProperty<List<PlayerDataAsset>>`, 公開名`SelectedPlayers`) — 宣言・公開はされているが、コード全体を検索してもどこからも書き込まれていない。実際のプレイヤー編成の参照元は[EditMemberManager](EditMemberManager.md)の`PlayerMembers`であり、このプロパティは現状使われていないデッドフィールドと見られる(旧Notion設計には無かった発見)。
- `_isSelectedInformation`(bool, 公開名`IsSelectedInformation`) — EnemyInformation画面で本文スクロールモードに入っているかどうか。[EditCursorSystem](EditCursorSystem.md)がこれを見て上下入力の意味(カーソル移動 or スクロール)を切り替える。
- `_missionSelectConfirmSubscriptions`ほか画面ごとの`CompositeDisposable` — DIで注入されるインスタンスと実際に画面に並ぶ要素インスタンスが別物になるため、各`InitializeXxx`で生成した実インスタンスへその場で確定通知を購読し直す必要がある。再生成のたびに古い購読が残らないよう型ごとに張り直す(`EditMenuManager.cs:68-75`)。

## 各メソッドの解説

### コンストラクタ
- `editMemberManager.PlayerDatabase`を購読し、プレイヤーDBのロード完了時に`InitializeCharacterSelect`を呼ぶ。
- `_homeElements`の変化を`editMemberManager.RecalculateMembers`へ能動的に通知する。HomeElementsの所有者はこのクラスであり、[EditMemberManager](EditMemberManager.md)側から逆に購読すると循環依存になるため、片方向の通知にしている(`EditMenuManager.cs:24-25`、[EditMemberManager](EditMemberManager.md)側にも対応するコメントあり)。
- `missionDatabase.IsLoadedMissions`を購読し、ロード完了で`InitializeMissionSelect`を呼ぶ。
- Difficulty一覧はDB由来ではなく固定enumなので、コンストラクタで直接`InitializeDifficulty()`を呼ぶ。

### ChangeMenuType / MaxIndex / BackIndexFor / FindBackIndex
- `ChangeMenuType(menuType, initialIndex=1)`は、その画面の要素数から`MaxIndex`を、`IEditMenuElement._editMenuElementType == Back`となる要素の`_instanceIndex`から`BackIndex`を求め、新しい`CursorSetupData`を`_setupData`に流す。
- `FindBackIndex<T>`はジェネリックで各画面の要素リストを走査するため、画面固有の型を意識せずにBack要素の位置だけを取り出せる。

### InitializeXxx / OnXxxConfirmed の各ペア
- 5画面それぞれについて「要素リストを構築 → 各要素の`OnConfirmedFromXxx`をまとめて購読 → リストを公開プロパティへセット」という同じ形のペアがある。
- `InitializeMissionSelect`: ミッションDBの各`MissionDataAsset`を`MissionSelectElement`化。初回だけ`ChangeMenuType(EditMenuType.MissionSelect, 0)`とInitialIndexを0にしている(`EditMenuManager.cs:164`)。
- `OnMissionSelectConfirmed`: 選択ミッションを`_currentMission`に保存し、DifficultySelectへ遷移。
- `InitializeDifficulty`/`OnDifficultySelectConfirmed`: Difficulty enumから要素を組む(先頭にBack)。確定時はBackなら`OnBack()`、それ以外なら`_editMemberManager.SetEnemiesAsync`でエネミーDBをロードしつつHome画面を初期化して遷移。
- `InitializeHome`/`OnHomeConfirmed`: `_currentMission.DifficultyEnemyPairs`から選択難易度のエネミー一覧を引いてHome要素(Back/CharacterFrame×3/EnemyFrame×N/Submit)を構築。確定時はCharacterFrameならCharacterSelectへ、EnemyFrameならEnemyInformationへ、SubmitならBattleシーンへ遷移(後述)。
- `InitializeCharacterSelect`/`OnCharacterSelectConfirmed`: 他スロットが既に選んでいるキャラクターは`isAlreadySelected`で選択不可にする(自分自身が現在編集中のスロットなら除外)。確定時、既に自分のスロットが選んでいるキャラクターを再選択した場合は割り当て解除、それ以外は`SetPlayer`で割り当ててから`OnBack()`(この画面が最深部のため常に一段戻る)。
- `InitializeEnemyInformation`/`OnEnemyInformationConfirmed`: 確定でスクロールモード(`_isSelectedInformation`)に入る。Back確定で抜ける。

### Submit確定時のシーン遷移 (`OnHomeConfirmed`, `EditMenuManager.cs:278-282`)
```csharp
case EditMenuElementType.Submit:
    if(_editMemberManager.PlayerMembers.CurrentValue.Count == 0) return;
    _battleSetupData.Set(_editMemberManager.PlayerMembers.CurrentValue, _editMemberManager.EnemyMembers.CurrentValue);
    SceneManager.LoadSceneAsync(_currentMission.BattleSceneName, LoadSceneMode.Single);
break;
```
プレイヤーが1人も編成されていなければ何もせず抜ける。編成があれば`BattleSetupData`にプレイヤー/エネミー編成を書き込んでから`_currentMission.BattleSceneName`でBattleシーンをロードする。

### SetPlayer
- `_homeElements`の該当インデックスの要素に対して`_playerDataAsset`を直接書き換える。リストの参照自体は変わらないため、R3の変更検知を効かせるために明示的に`_homeElements.ForceNotify()`を呼ぶ。

## 協働クラス
- [EditMemberManager](EditMemberManager.md): プレイヤーDB購読・編成結果の再計算依頼先。
- [EditCursorSystem](EditCursorSystem.md): `SetupData`/`IsSelectedInformation`を購読してカーソル制御を行う側。逆にこのクラスからCursorSystemへの直接参照は無い。
- [IEditMenuElement](IEditMenuElement.md): 各画面要素の共通インターフェース。`FindBackIndex`などがジェネリックにこれを扱う。
- CharacterDatabase/MissionDatabase/BattleSetupData: DI注入される非Editスコープのデータ層。
