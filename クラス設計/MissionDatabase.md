---
tags: [Edit, Database]
defined_file: Assets/Project/Scripts/Database/MissionDatabase.cs
---

# MissionDatabase

## 概要
ミッションマスタデータ(`MissionDataAsset`)をAddressablesの`"Mission"`ラベルから非同期ロードするだけの薄いデータ層。`IAsyncStartable`としてVContainerのエントリポイントに登録され、シーン起動時に自動的に`StartAsync`が実行される。

## 主なフィールド・プロパティ
- `_isLoadedMissions`(`ReactiveProperty<bool>`, 公開名`IsLoadedMissions`) — ロード完了フラグ。初期値`false`。
- `Missions`(`List<MissionDataAsset>`, `private set`) — ロード完了後にのみ有効な値が入る。ロード完了前に参照すると`null`。

## StartAsync
```csharp
// MissionDatabase.cs:16-21
public async UniTask StartAsync(CancellationToken cancellation)
{
    var missions = await Addressables.LoadAssetsAsync<MissionDataAsset>("Mission", callback: null).Task.AsUniTask().AttachExternalCancellation(cancellation);
    Missions = missions.ToList();
    _isLoadedMissions.Value = true;
}
```
`"Mission"`ラベルが付いた`MissionDataAsset`をまとめてロードし、`Missions`にセットしてから`IsLoadedMissions`をtrueにする。[MissionDatabase](MissionDatabase.md)自身は個別ミッションの遅延ロードやキャッシュのような仕組みは持たず、起動時に全件ロードする一括方式。

## Dispose
`_isLoadedMissions`のReactivePropertyを破棄するのみ。

## 協働クラス
- [EditMenuManager](EditMenuManager.md): `IsLoadedMissions`を購読し、trueになった時点で`Missions`を使って`InitializeMissionSelect`を呼びMissionSelect画面の要素を構築する唯一の消費者。
