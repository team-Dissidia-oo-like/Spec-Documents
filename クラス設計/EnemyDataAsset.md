---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Character/EnemyDataAsset.cs
---

# EnemyDataAsset

## 概要
[CharacterDataAsset](CharacterDataAsset.md)を継承し、敵キャラクター固有のデータとして、情報テキスト(`_informationText`)・保有アビリティ一覧(`Abilities`)・HPストッパー設定(`HpStoppers`)を追加で保持するScriptableObject。`[CreateAssetMenu(fileName = "EnemyData", menuName = "Scriptable Objects/EnemyDataAsset")]`属性により、Unityエディタのメニューから直接アセットとして新規作成できる。

独自のロジックは持たず、[CharacterDataAsset](CharacterDataAsset.md)が持つ共通ステータスに敵固有のフィールドを追加しているだけ。

## フィールド/プロパティ
- `_informationText : string` — Edit画面のEnemyInformation画面で表示する敵の説明文。
- `Abilities : List<AbilityDataAsset>`(デフォルト空リスト) — この敵が使用可能なアビリティ一覧。
- `HpStoppers : List<HpStopperSetting>`(デフォルト空リスト) — 敵ギミック「HPストッパー」の設定。段階式(リストの先頭から順にアクティブになる)。空リスト、または全要素の`ReleaseCondition`が未設定の場合はこの敵にストッパーは無いものとして扱われる。プレイヤー側にはこのフィールドが無く、HPストッパーは敵専用のギミックになっている([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。
- 基底クラス由来の`Id`/`Name`/`HP`/`Attack`/`Defense`/`Speed`/`AttributeResistance`/`AttackTypeResistance`/`Icon`はすべてそのまま継承。

## 用途
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が、`Abilities`を含む各フィールドの値から[CharacterStatus](CharacterStatus.md)を構築する。`HpStoppers`の各要素からは[HpStopper](HpStopper.md)インスタンスが生成され、先頭が`CharacterStatus.HpStopper`、残りが`CharacterStatus.HpStopperQueue`へ振り分けられる。
- Edit画面の`EnemyFrame_ChildView`/[EnemyInformation_ChildView](EnemyInformation_ChildView.md)が`Icon`/`_informationText`を表示する。

## 協働クラス
- [CharacterDataAsset](CharacterDataAsset.md) — 基底クラス。
- [BattleMemberManager](BattleMemberManager.md) — このアセットから`CharacterStatus`を構築する側。
- [EnemyInformationElement](EnemyInformationElement.md) — このアセットを保持し、Edit画面の要素として扱う側。
- [HpStopperSetting](HpStopperSetting.md) — `HpStopper`の型。停止HP値と[HpStopperReleaseCondition](HpStopperReleaseCondition.md)への参照を持つ。
- `PlayerDataAsset` — 対をなすプレイヤー側の具象クラス(対応するクラス設計ファイルは本バッチで別途作成)。
