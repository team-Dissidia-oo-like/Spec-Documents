---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Character/EnemyDataAsset.cs
---

# EnemyDataAsset

## 概要
[CharacterDataAsset](CharacterDataAsset.md)を継承し、敵キャラクター固有のデータとして、情報テキスト(`_informationText`)と保有アビリティ一覧(`Abilities`)を追加で保持するScriptableObject。`[CreateAssetMenu(fileName = "EnemyData", menuName = "Scriptable Objects/EnemyDataAsset")]`属性により、Unityエディタのメニューから直接アセットとして新規作成できる。

独自のロジックは持たず、[CharacterDataAsset](CharacterDataAsset.md)が持つ共通ステータスに敵固有のフィールドを追加しているだけ。

## フィールド/プロパティ
- `_informationText : string` — Edit画面のEnemyInformation画面で表示する敵の説明文。
- `Abilities : List<AbilityDataAsset>`(デフォルト空リスト) — この敵が使用可能なアビリティ一覧。
- 基底クラス由来の`Id`/`Name`/`HP`/`Attack`/`Defense`/`Speed`/`AttributeResistance`/`AttackTypeResistance`/`Icon`はすべてそのまま継承。

## 用途
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が、`Abilities`を含む各フィールドの値から[CharacterStatus](CharacterStatus.md)を構築する。
- Edit画面の`EnemyFrame_ChildView`/[EnemyInformation_ChildView](EnemyInformation_ChildView.md)が`Icon`/`_informationText`を表示する。

## 協働クラス
- [CharacterDataAsset](CharacterDataAsset.md) — 基底クラス。
- [BattleMemberManager](BattleMemberManager.md) — このアセットから`CharacterStatus`を構築する側。
- [EnemyInformationElement](EnemyInformationElement.md) — このアセットを保持し、Edit画面の要素として扱う側。
- `PlayerDataAsset` — 対をなすプレイヤー側の具象クラス(対応するクラス設計ファイルは本バッチで別途作成)。
