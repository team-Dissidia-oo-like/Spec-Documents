---
tags: [Edit, Database]
defined_file: Assets/Project/Scripts/Database/EditUiDatabase.cs
---

# EditUiDatabase

## 概要
Edit画面で使う8種類のUIプレハブ(`GameObject`)をAddressablesから非同期ロードするデータ層。`IAsyncStartable`としてシーン起動時に`StartAsync`が実行され、ロード結果を`EditMenuElementType`をキーとした辞書にまとめて公開する。[MissionDatabase](MissionDatabase.md)/[CharacterDatabase](CharacterDatabase.md)がマスタデータ(ScriptableObject)を扱うのに対し、こちらはUIプレハブそのものを扱う点が異なる。

## 主なフィールド・プロパティ
- `_isLoadedEditUis`(`ReactiveProperty<bool>`, 公開名`IsLoadedEditUis`) — ロード完了フラグ。
- `EditUiObjects`(`Dictionary<EditMenuElementType, GameObject>`, `private set`) — ロード完了後に有効になる、要素種別→プレハブの対応表。

## StartAsync
```csharp
// EditUiDatabase.cs:16-65 (要約)
var missionObj = Addressables.LoadAssetAsync<GameObject>("MissionObject")...;
var difficultyObj = Addressables.LoadAssetAsync<GameObject>("DifficultyObject")...;
// ...(CharacterFrame/EnemyFrame/Submit/Character/EnemyInformation/Backの計8種)

var (missionUi, difficultyUi, characterFrameUi, enemyFrameUi, submitUi, characterUi, enemyInformationUi, backUi)
    = await UniTask.WhenAll(missionObj, difficultyObj, characterFrameObj, enemyFrameObj, submitObj, characterObj, enemyInformationObj, backObj);

EditUiObjects = new Dictionary<EditMenuElementType, GameObject> { /* 8エントリ */ };
_isLoadedEditUis.Value = true;
```
[MissionDatabase](MissionDatabase.md)/[CharacterDatabase](CharacterDatabase.md)のようなAddressablesラベルによる一括ロードではなく、個別キー(`"MissionObject"`, `"DifficultyObject"`, `"CharacterFrameObject"`, `"EnemyFrameObject"`, `"SubmitMenuObject"`, `"CharacterObject"`, `"EnemyInformationObject"`, `"BackMenuObject"`)を8本並行でロードし、`UniTask.WhenAll`でまとめて待ち合わせてから辞書化する。プレハブの種類は`EditMenuElementType`(`IEditMenuElement`定義側のenum)の8値に対応する。

## Dispose
`_isLoadedEditUis`のReactivePropertyを破棄するのみ。

## 協働クラス
- [EditUiManager](EditUiManager.md): `IsLoadedEditUis`を購読する唯一の消費者。ロード完了後、`EditUiObjects`から`EditMenuType`ごとの部分集合を組み立てて`_editUiComponents`(`EditMenuType → EditMenuElementType → GameObject`)を構築する。
- [IEditMenuElement](IEditMenuElement.md): `EditMenuElementType`enumの定義元。`EditUiObjects`のキー型として使われる。
