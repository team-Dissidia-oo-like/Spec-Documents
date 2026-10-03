---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattleIntro_ViewModel.cs
---

# BattleIntro_ViewModel

## 概要
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)が配置すべき味方/敵の人数(AllyCount/EnemyCount)を、コンストラクタでBattleMemberManager.Charactersから集計して公開する薄いViewModel。
- あわせて、演出冒頭に表示するクエスト名(QuestName)を[BattleSetupData](BattleSetupData.md)`.Mission`から解決して公開する。表示は[QuestName_View](QuestName_View.md)が担う。
- 戦闘開始演出の完了状態(IsIntroFinished)と完了通知(NotifyIntroFinished)は、自身では状態を持たず[BattleIntroState](BattleIntroState.md)へそのまま中継するだけの窓口になっている。

## フィールド/プロパティ
- `AllyCount : int` / `EnemyCount : int` — 配置すべき味方/敵の人数。コンストラクタで確定する読み取り専用。
- `QuestName : string` — Edit画面で選択されたミッション名。ミッションが未設定(Edit画面を経由せず戦闘シーン単体でPlayした場合など)なら空文字になる。
- `IsIntroFinished : ReadOnlyReactiveProperty<bool>` — [BattleIntroState](BattleIntroState.md)`.IsFinished`をそのまま公開するプロパティ。

## 各メソッドの解説

### BattleIntro_ViewModel(コンストラクタ)
- publicなコンストラクタ。battleMemberManager.CharactersをTeamで絞り込んでCount集計し、AllyCount/EnemyCountを確定させる。あわせて`battleSetupData.Mission`から`QuestName`を解決する(Missionがnullなら空文字)(`BattleIntro_ViewModel.cs:10-16`)。
- VContainerによるDI解決時に、BattleIntro_ViewModelがコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleMemberManager: 戦闘中1つだけ存在するBattleMemberManager(全キャラクターのCharacterStatus一覧を保持するマネージャー)がDIされる
  - introState: 戦闘開始演出の完了状態を保持する[BattleIntroState](BattleIntroState.md)がDIされ、フィールドにそのまま保持される
  - battleSetupData: Edit画面から引き継がれた編成データ[BattleSetupData](BattleSetupData.md)がDIされる。`Mission`からクエスト名を取り出すためだけに使い、フィールドには保持しない

### NotifyIntroFinished
- publicなメソッド。`_introState.NotifyFinished()`をそのまま呼び出すだけの中継。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)`.OnIntroFinishedSignal`(Timeline上の`IntroFinished`シグナルの受け口)から呼ばれる。
- 引数
  - (なし)

## 用途
`BattleLifetimeScope`が`Lifetime.Singleton`で登録し、[FieldCharacter_ParentView](FieldCharacter_ParentView.md)・[QuestName_View](QuestName_View.md)・[Turn_ParentView](Turn_ParentView.md)・[AllyStatus_ParentView](AllyStatus_ParentView.md)・[EnemyStatus_ParentView](EnemyStatus_ParentView.md)の各`Construct`へDIされる。

## 協働クラス
- [BattleIntroState](BattleIntroState.md) — 完了状態の実体。`IsFinished`/`NotifyFinished`を中継する相手
- [BattleMemberManager](BattleMemberManager.md) — AllyCount/EnemyCountの算出元
- [BattleSetupData](BattleSetupData.md) — クエスト名(Mission)の取得元
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — 人数の参照元かつ完了通知の呼び出し元
- [QuestName_View](QuestName_View.md) — `QuestName`の参照元
- [Turn_ParentView](Turn_ParentView.md) / [AllyStatus_ParentView](AllyStatus_ParentView.md) / [EnemyStatus_ParentView](EnemyStatus_ParentView.md) — `IsIntroFinished`を購読して表示開始を待つ側
