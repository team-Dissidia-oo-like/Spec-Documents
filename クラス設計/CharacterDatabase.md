---
tags: [Edit, Database]
defined_file: Assets/Project/Scripts/Database/CharacterDatabase.cs
---

# CharacterDatabase

## 概要
プレイヤーキャラクター・敵キャラクターのマスタデータ(`PlayerDataAsset`/`EnemyDataAsset`)をAddressablesから非同期ロードするデータ層。`IAsyncStartable`としてVContainerのエントリポイントに登録され、`RootLifeTimeScope`でルートスコープに`AsSelf`登録される(`builder.RegisterEntryPoint<CharacterDatabase>().AsSelf()`)。

Player側とEnemy側でロード方式が異なる2階建て構成になっている。
- **Player**: `StartAsync`(`IAsyncStartable`)でシーン起動時に`"Player"`ラベルから一括ロードする。
- **Enemy**: `LoadMissionEnemyDataAssetsAsync(key)`で、ミッションが確定した時点で呼び出し側(`EditMemberManager.SetEnemiesAsync`)が能動的にトリガーする遅延ロード。

## 主なフィールド・プロパティ
- `_isLoadedPlayers`(`ReactiveProperty<bool>`, 公開名`IsLoadedPlayers`) / `PlayerDataAssets`(`List<PlayerDataAsset>`, `private set`) — Player側のロード完了フラグと結果。
- `_isLoadedEnemies`(`ReactiveProperty<bool>`, 公開名`IsLoadedEnemies`) / `EnemyDataAssets`(`List<EnemyDataAsset>`, `private set`) — Enemy側のロード完了フラグと直近ロード結果。
- `_currentEnemyKey`(`string`) — 直近に`LoadMissionEnemyDataAssetsAsync`でロードしたAddressablesキー(ミッション名)。

## StartAsync
`"Player"`ラベルの`PlayerDataAsset`をまとめてロードし、`PlayerDataAssets`にセットして`IsLoadedPlayers`をtrueにする。`MissionDatabase.StartAsync`とほぼ同型。

## LoadMissionEnemyDataAssetsAsync
```csharp
// CharacterDatabase.cs:31-51
public async UniTask<List<EnemyDataAsset>> LoadMissionEnemyDataAssetsAsync(string key)
{
    if(_currentEnemyKey == key && EnemyDataAssets != null) return EnemyDataAssets;

    try
    {
        _isLoadedEnemies.Value = false;
        IList<EnemyDataAsset> enemies = await Addressables.LoadAssetsAsync<EnemyDataAsset>(key, callback: null).Task.AsUniTask();
        EnemyDataAssets = enemies.ToList();
        _currentEnemyKey = key;
        _isLoadedEnemies.Value = true;
        return EnemyDataAssets;
    }
    catch (Exception ex)
    {
        UnityEngine.Debug.LogError($"{key}というタグは存在しません : {ex}");
        _isLoadedEnemies.Value = false;
        return null;
    }
}
```
- `key`はミッション名がそのままAddressablesのラベルとして使われる想定([EditMenuManager](EditMenuManager.md)側の`EnemyDatabaseKey()`が`_currentMission.Name`を返す)。
- 同じキーで既にロード済みなら`Addressables`を再ロードせず`EnemyDataAssets`をそのまま返す簡易キャッシュを持つ。
- ラベルが存在しない場合は例外を捕捉してエラーログを出し、`IsLoadedEnemies`をfalseに戻して`null`を返す(呼び出し側はnullを想定して扱う必要がある)。

**旧Notion設計との相違**: メソッドのコメントに「missionとdifficultyが確定した瞬間に発火する（予定）」とあり将来対応の含みを持たせているが、実装済みの現行コードでは既に[EditMenuManager](EditMenuManager.md)の`OnDifficultySelectConfirmed`から`_editMemberManager.SetEnemiesAsync(_characterDatabase, EnemyDatabaseKey())`という形で「難易度確定時」に呼ばれており、「予定」というコメントは実態と食い違っている(実装済み)。

## Dispose
`_isLoadedPlayers`/`_isLoadedEnemies`双方のReactivePropertyを破棄する。

## タグについて(Edit/Battleどちらのスコープか)
`Assets/Project/Scripts/Battle/`配下を検索してもこのクラスへの参照は無く、参照元は[EditMenuManager](EditMenuManager.md)・[EditMemberManager](EditMemberManager.md)・`RootLifeTimeScope`(DI登録)・テストコードのみ。BattleシーンはEdit画面で確定した`BattleSetupData`経由でメンバー情報を受け取るのみで、`CharacterDatabase`自体には依存していない。そのため`tags`は`[Edit, Database]`とした(Battleタグは付与していない)。

## 協働クラス
- [EditMemberManager](EditMemberManager.md): `IsLoadedPlayers`を購読して`PlayerDatabase`へ反映し、`SetEnemiesAsync`経由で`LoadMissionEnemyDataAssetsAsync`を呼び出す主な消費者。
- [EditMenuManager](EditMenuManager.md): コンストラクタでDI注入され、`EnemyDatabaseKey()`(ミッション名)を`_editMemberManager.SetEnemiesAsync`に渡すトリガー役。
