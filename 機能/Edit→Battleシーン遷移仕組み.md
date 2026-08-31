# Edit→Battleシーン遷移仕組み

## 概要
Editシーン(編成・ミッション選択)でSubmitを確定したときにBattleシーンへ遷移し、編成したパーティー情報を持ち込む仕組み。チケット[No.78](https://app.notion.com/p/3bc5414bc8b7803692b0d6b615c7add5)で実装。Unityのシーン遷移はデフォルトでは全オブジェクトが破棄されるため、VContainerの`DontDestroyOnLoad`と単純なデータコンテナでシーンをまたぐ情報を受け渡している。

```mermaid
sequenceDiagram
    participant Root as RootLifeTimeScope
    participant Setup as BattleSetupData
    participant EMM as EditMenuManager
    participant SM as SceneManager
    participant BScope as BattleLifetimeScope
    participant BMM as BattleMemberManager
    participant BInit as BattleInitializer
    participant BLoop as BattleLoop

    Note over Root,Setup: Editシーン起動時(RootLifeTimeScope.Awake/Configure)
    Root->>Root: DontDestroyOnLoad(gameObject)
    Root->>Setup: Singletonとして登録
    EMM->>Setup: (この時点ではまだSetしない)

    Note over EMM,SM: Home画面でSubmit要素をConfirm
    EMM->>EMM: PlayerMembers件数チェック(0人なら早期return)
    EMM->>Setup: Set(PlayerMembers, EnemyMembers)
    EMM->>SM: LoadSceneAsync(_currentMission.BattleSceneName, Single)

    Note over SM,BLoop: Battleシーンロード完了(RootLifeTimeScopeは永続化されたまま生存)
    SM->>BScope: シーン上のBattleLifetimeScope.Configureが実行
    BScope->>BMM: new BattleMemberManager(Setup)
    BMM->>Setup: Players/Enemies を読み出しCharacterStatusを構築
    BScope->>BInit: RegisterEntryPointで起動
    BInit->>BLoop: StartAsync内でRunAsync(cancellation)を待機
```

## クラス図
```mermaid
classDiagram
    class RootLifeTimeScope {
        +Awake()
        +Configure()
    }
    class BattleSetupData {
        +List~PlayerDataPositionPair~ Players
        +List~EnemyDataPositionPair~ Enemies
        +Set(players, enemies)
    }
    class EditMenuManager {
        +OnHomeConfirmed()
    }
    class BattleLifetimeScope {
        +Configure()
    }
    class BattleMemberManager {
        +IReadOnlyList~CharacterStatus~ Characters
    }
    class BattleInitializer {
        +StartAsync(cancellation)
    }
    class BattleLoop {
        +RunAsync(cancellation)
    }
    class MissionDataAsset {
        +string BattleSceneName
    }

    RootLifeTimeScope --> BattleSetupData : Singleton登録
    EditMenuManager --> BattleSetupData : Set()で書き込み
    EditMenuManager --> MissionDataAsset : BattleSceneNameを参照
    BattleLifetimeScope --> BattleMemberManager : 登録(コンストラクタ注入)
    BattleMemberManager --> BattleSetupData : 読み出し
    BattleLifetimeScope --> BattleInitializer : RegisterEntryPoint
    BattleInitializer --> BattleLoop : RunAsyncを待機
```

## シーンをまたいで生きるオブジェクト: RootLifeTimeScope
[RootLifeTimeScope](../クラス設計/RootLifeTimeScope.md)(`Assets/Project/Scripts/RootLifeTimeScope.cs`)は`Awake`で自身の二重生成を防ぐガードを持ち、`DontDestroyOnLoad`で永続化する。

```c#
protected override void Awake()
{
    if (FindObjectsByType<RootLifeTimeScope>(FindObjectsSortMode.None).Length > 1)
    {
        Destroy(gameObject);
        return;
    }
    DontDestroyOnLoad(gameObject);
    base.Awake();
}
```

`Configure`では`CharacterDatabase`/`MissionDatabase`/`EditUiDatabase`を`RegisterEntryPoint`で登録しているのに加え、シーン遷移をまたぐ状態として[BattleSetupData](../クラス設計/BattleSetupData.md)をSingleton登録している(`RootLifeTimeScope.cs:19-33`)。このSingletonインスタンスがEdit側とBattle側で同一のものを参照することが、シーン間データ受け渡しの肝となる。

## BattleSetupData: シーン間の受け渡しデータ
[BattleSetupData](../クラス設計/BattleSetupData.md)(`Assets/Project/Scripts/Battle/BattleSetupData.cs`)は`Players`/`Enemies`のリストを保持するだけの単純なコンテナ。

```c#
public class BattleSetupData
{
    public List<PlayerDataPositionPair> Players { get; private set; } = new();
    public List<EnemyDataPositionPair> Enemies { get; private set; } = new();

    public void Set(List<PlayerDataPositionPair> players, List<EnemyDataPositionPair> enemies)
    {
        Players = players;
        Enemies = enemies;
    }
}
```

## 遷移トリガー: EditMenuManager.OnHomeConfirmed
Home画面でSubmit要素がConfirmされたとき、[EditMenuManager](../クラス設計/EditMenuManager.md)の`EditMenuManager.cs:278-282`で以下が実行される。

```c#
case EditMenuElementType.Submit:
    if(_editMemberManager.PlayerMembers.CurrentValue.Count == 0) return;
    _battleSetupData.Set(_editMemberManager.PlayerMembers.CurrentValue, _editMemberManager.EnemyMembers.CurrentValue);
    SceneManager.LoadSceneAsync(_currentMission.BattleSceneName, LoadSceneMode.Single);
break;
```

パーティー0人でのSubmitをガードしてから(`_editMemberManager.PlayerMembers`の件数チェック)、`BattleSetupData`に編成情報を詰め、`_currentMission.BattleSceneName`([MissionDataAsset](../クラス設計/MissionDataAsset.md)が保持)に向けて非同期でシーンをロードする。

設計判断の経緯: 当初は`EditInitializer`が`Submited`を購読して遷移を行う設計(PR #119)だったが、レビュー指摘を受け遷移処理を[EditMenuManager](../クラス設計/EditMenuManager.md)に集約した(コミット`2ffd0ca`)。現在[EditInitializer](../クラス設計/EditInitializer.md).StartAsyncは空実装である。

## Battle側の受け口: BattleLifetimeScope / BattleInitializer
[BattleLifetimeScope](../クラス設計/BattleLifetimeScope.md)(BattleシーンのDIコンテナ)が[BattleMemberManager](../クラス設計/BattleMemberManager.md)を登録し、そのコンストラクタで`BattleSetupData`(RootLifeTimeScope由来の同一インスタンス)を注入され、`CharacterStatus`のリストを構築する(`BattleMemberManager.BuildCharacters`)。

```c#
public BattleMemberManager(BattleSetupData battleSetupData)
{
    _battleSetupData = battleSetupData;
    _characters = BuildCharacters(battleSetupData);
}
```

[BattleInitializer](../クラス設計/BattleInitializer.md)は`RegisterEntryPoint`で登録される初期化エントリポイント。2026-08-19時点では`BattleMemberManager`/`TurnManager`/`Turn_ViewModel`を受け取るだけで中身が空だったが、2026-08-29のNo.94で[BattleLoop](../クラス設計/BattleLoop.md)を起動する配線が入り、`StartAsync`は`_battleLoop.RunAsync(cancellation)`を待つだけの実装になった(`BattleInitializer.cs:12-27`)。戦闘開始演出(`BattleIntroState`)の完了待ち・ターン進行・アビリティ実行といった一連のバトルフローはBattleLoop側に実装されている(詳細は[戦闘開始演出(完了通知基盤)](戦闘開始演出(完了通知基盤).md)を参照)。

## シーン設定
[MissionDataAsset](../クラス設計/MissionDataAsset.md).BattleSceneNameでミッションごとの遷移先シーン名を保持。Build Settingsに`Edit`/`battle-1`を登録済み(PR #117)。

## 未実装として残っている部分
特になし。Edit→Battleの発火点自体は#78で完成しており、Battleシーン側の演出・戦闘フロー(BattleLoop以降)は別機能([ターン進行システム(CTBゲージ式)](ターン進行システム(CTBゲージ式).md)、[戦闘開始演出(完了通知基盤)](戦闘開始演出(完了通知基盤).md))として扱う。
