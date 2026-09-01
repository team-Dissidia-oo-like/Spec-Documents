---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Character/PlayerDataAsset.cs
---

# PlayerDataAsset

## 概要
[CharacterDataAsset](CharacterDataAsset.md)を継承し、プレイヤーキャラクター固有のデータとして保有アビリティ一覧(`Abilities`)を追加で保持するScriptableObject。`[CreateAssetMenu(fileName = "PlayerData", menuName = "Scriptable Objects/PlayerDataAsset")]`属性により、Unityエディタのメニューから直接アセットとして新規作成できる。

[EnemyDataAsset](EnemyDataAsset.md)と異なり情報テキストは持たず、`Abilities`のみを追加している。

## フィールド/プロパティ
- `Abilities : List<AbilityDataAsset>`(デフォルト空リスト) — このプレイヤーキャラクターが使用可能なアビリティ一覧。
- 基底クラス由来の`Id`/`Name`/`HP`/`Attack`/`Defense`/`Speed`/`AttributeResistance`/`AttackTypeResistance`/`Icon`はすべてそのまま継承。

## 用途
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が、`Abilities`を含む各フィールドの値から[CharacterStatus](CharacterStatus.md)を構築する。
- Edit画面の[Character_ChildView](Character_ChildView.md)/[CharacterSelectElement](CharacterSelectElement.md)/[HomeElement](HomeElement.md)が、Edit画面でのプレイヤー選択・編成表示のために保持・参照する。

## 協働クラス
- [CharacterDataAsset](CharacterDataAsset.md) — 基底クラス。
- [BattleMemberManager](BattleMemberManager.md) — このアセットから`CharacterStatus`を構築する側。
- [CharacterSelectElement](CharacterSelectElement.md) / [HomeElement](HomeElement.md) — Edit画面でこのアセットを保持・表示する側。
- [EnemyDataAsset](EnemyDataAsset.md) — 対をなす敵側の具象クラス。
