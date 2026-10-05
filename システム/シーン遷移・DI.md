# シーン遷移・DI

## 関連ページ
- [設計判断: シーン遷移・DI](../設計判断/シーン遷移・DI.md) — このシステムで何をなぜ決めたか（5件・うち不可逆1件）
- [設計判断: 横断](../設計判断/横断.md) — VContainerで誰にも注入されないクラスを構築させる方法（D-013）の出どころ
- [システム: 編成・ミッション選択](編成・ミッション選択.md) — Edit→Battleの発火点。`BattleSetupData` へ書き込む側
- [システム: 戦闘終了・結果](戦闘終了・結果.md) — Battle→Editの発火点
- [システム: マスターデータ](マスターデータ.md) — `RootLifeTimeScope` に登録されている3つのDatabase
- コード: `RootLifeTimeScope.cs`, `Battle/BattleSetupData.cs`, `Battle/BattleLifetimeScope.cs`, `Edit/EditLifetimeScope.cs`

## 概要
シーンをまたいで生き続けるDIコンテナと、シーン間で持ち回るデータの置き場所。
Unityのシーン遷移では全オブジェクトが破棄されるため、`RootLifeTimeScope` を `DontDestroyOnLoad` で永続化し、
その子スコープとして各シーンの `LifetimeScope` をぶら下げる形で「シーンを越える1インスタンス」を作っている。
[ticket-78](https://app.notion.com/p/3bc5414bc8b7803692b0d6b615c7add5)でEdit→Battleの経路を実装し、[ticket-171](https://app.notion.com/p/3d65414bc8b78102beacf783cd0fb059)で往復（Battle→Edit→Battle）に耐えるよう親スコープの解決方法を直した。

**担うのは「越える仕組み」だけ。** 誰がいつ遷移を起こすかは各シーン側のシステムの担当。

## ゲームとしての仕様
プレイヤーから見える振る舞いはほぼ無い。影響が出るのは次の点だけ。

- Edit画面でSubmitを押すと、選んだミッションの戦闘シーンへ移り、編成したパーティがそのまま出てくる。
- 戦闘が終わる（またはリタイアする）とEdit画面へ戻る。**戻ったとき編成内容は残っていない**（初期状態から選び直す）。
- **Edit→Battle→Edit→Battle と往復しても壊れない。** 一度壊れていた（Editへ戻ると画面が何も描画されなくなる）のを[ticket-171](https://app.notion.com/p/3d65414bc8b78102beacf783cd0fb059)で直した。
- 開発者向け: Edit画面を通さず戦闘シーンを直接Playしても、Inspectorに入れた仮の味方・敵で戦闘が始まる。

## 全体の流れ
```mermaid
sequenceDiagram
    participant Root as RootLifeTimeScope
    participant Setup as BattleSetupData
    participant MMgr as EditMenuManager
    participant SMgr as SceneManager
    participant BScope as BattleLifetimeScope
    participant BInit as BattleInitializer

    Root->>Root: Awake で重複ガード → DontDestroyOnLoad
    Root->>Setup: Singletonとして登録（Database3種はRegisterEntryPoint）
    MMgr->>Setup: Set(PlayerMembers, EnemyMembers)
    MMgr->>SMgr: LoadSceneAsync(MissionDataAsset.BattleSceneName, Single)
    SMgr->>BScope: シーン上の BattleLifetimeScope が Awake / Configure
    BScope->>Setup: 空ならInspectorの仮データで埋める（最初のBuildCallback）
    BScope->>BScope: Model / ViewModel / View を登録し BattleMemberManager が Setup を読む
    BScope->>BInit: RegisterEntryPoint で起動し BattleLoop.RunAsync を待つ

    BScope->>Root: FindParent() が RootLifeTimeScope.Instance を直接返す
```

`EditLifetimeScope` も同じ `FindParent()` のオーバーライドを持ち、Edit側では専用のエントリポイントを置かず、`EditMenu_ParentView` のDI解決チェーンが各Managerの構築を兼ねている（→ D-084）。

## 登場クラス
| クラス | 層 | 何をするか |
|---|---|---|
| `RootLifeTimeScope` | — | 永続化する唯一のスコープ。重複ガード・`static Instance`・Database3種と `BattleSetupData` の登録 |
| `BattleSetupData` | Model | `Players`／`Enemies` のリストと `Set()` だけを持つ可変コンテナ。シーンを越える唯一の状態 |
| `PlayerDataPositionPair` / `EnemyDataPositionPair` | Model | 「どのマスターデータを、チーム内の何番目に置くか」の組 |
| `EditLifetimeScope` | — | Editシーンのコンテナ。Model5種・ViewModel1種・`EditMenu_ParentView` を登録 |
| `BattleLifetimeScope` | — | Battleシーンのコンテナ。Model／ViewModel／Viewの全登録と、デバッグ用仮データの投入 |
| `BattleMemberManager` | Model | `BattleSetupData` を読んで `CharacterStatus` のリストを組む、Battle側の入口 |
| `BattleInitializer` | Model | `RegisterEntryPoint` される起動点。`BattleLoop.RunAsync` を待つだけ |
| `BattleResultService` / `BattleRetireService` | Model | Battle→Editの `LoadSceneAsync` を呼ぶ側 |
| `MissionDataAsset` | MasterSO | `BattleSceneName` で遷移先シーン名を持つ |

## 気をつける点
- **`RegisterBuildCallback` は登録順の単一チェーン。** `BattleLifetimeScope` でデバッグ用仮データの投入を一番先頭に登録しているのは、`RegisterEntryPoint`（→ `TurnManager` の構築）より後だとキャラクターが空のまま構築されて例外になるため。コールバックを足すときは順序を意識する。
- **`Lifetime.Singleton` は遅延解決。** 誰の依存にも現れないクラスは登録しただけでは構築されない。`RegisterBuildCallback(resolver => resolver.Resolve<T>())` で明示的に構築を強制する（→ [横断 D-013](../設計判断/横断.md)）。`BattlePauseCursorSystem`・`BattleResultManager` が該当。
- **`BattleSetupData` はクリアされない。** 一度Battleへ入ると、Editへ戻ったあともEdit側が上書きするまで前回の編成が残っている。「空かどうか」をデバッグ用仮データ投入の判定に使っているため、空に戻す処理を足すと戦闘シーン単体Playの挙動が変わる（→ D-081）。
- **シーン読込み直後の1フレームだけ、永続化された `RootLifeTimeScope` とシーン側に置かれた予備が共存しうる。** そのため親の解決を型検索に任せず `static Instance` を直接返している（→ D-082）。`Instance` を `null` に戻す処理を足すと `FindParent()` が型検索へフォールバックして同じ不具合が再発する。
- `RegisterComponentInHierarchy` はシーン上に実体が無いと解決時に失敗する。Viewを1つ足すたびにシーンへの配置とスコープへの登録の両方が必要。
- 遷移先シーンはBuild Settingsに登録されていないとロードできない（`Edit` / `battle-1` を登録済み）。

## やらないこと
- セーブデータ・永続化（`BattleSetupData` はメモリ上のみ。アプリを閉じると消える）
- ロード画面・遷移演出（`LoadSceneAsync` の完了を待たずに投げているだけ）
- Additiveなシーン読み込み（常に `LoadSceneMode.Single`）
- Battle→Editへ戦闘結果を持ち帰る経路（報酬・周回結果のシステム自体が無い。[戦闘終了・結果](戦闘終了・結果.md)参照）
- シーンをまたぐ状態を2つ目にする（増えたら `BattleSetupData` と同じ形で登録すればよいが、現時点では1つだけ）

## テストで保証されている挙動
- `RootLifeTimeScope_Test.cs` — 唯一のインスタンスがAwakeすると `static Instance` に自身が入ること、2つ目がAwakeすると自分のGameObjectを破棄すること、そのとき既存の `Instance` が上書きされないこと。`DontDestroyOnLoad` 自体はPlay Mode専用の機構なのでEditModeテストの対象外。
- `BattleLifetimeScope_Test.cs` / `EditLifetimeScope_Test.cs` — `FindParent()` が `Instance` 未設定なら `null`（型検索へフォールバック）、設定済みならその参照をそのまま返すこと。`Configure` を発火させないよう、GameObjectを非アクティブのまま `FindParent()` だけをリフレクションで呼んでいる。
- `BattleSetupData` と `Configure` の中身（登録漏れ）にはテストが無い。前者はプロパティとセッターだけ、後者はコンテナ構築がシーン上のコンポーネント検索を伴うため。
