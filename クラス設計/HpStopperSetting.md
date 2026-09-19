---
tags: [Battle, MasterSO]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/HpStopperSetting.cs
---

# HpStopperSetting

## 概要
HPストッパーの1段ぶんのマスターデータをまとめた`[Serializable]`なプレーンクラス。ScriptableObjectではなく、[EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`(リスト)の要素として埋め込まれる形で保存される([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。1体の敵が複数段のHPストッパーを持つ場合、リストの並び順がそのまま段の発動順になる。

停止HP値・発動メッセージ・解除メッセージはその敵・その段固有の値で他の敵と共有する意味が薄いため、設定全体を独立したアセットにはせず[EnemyDataAsset](EnemyDataAsset.md)側に直接持たせている。一方、解除条件の方は複数の敵・複数の段で使い回す余地があるのでScriptableObject参照([HpStopperReleaseCondition](HpStopperReleaseCondition.md))にしてある。各フィールドを個別に[EnemyDataAsset](EnemyDataAsset.md)へ並べるのではなくこのクラスにまとめているのは、Inspector上でHPストッパー1段ぶんの項目がまとまるようにするため。

## フィールド/プロパティ
- `StopHp : int`(既定値1) — この段が発動中、HPがこの値を下回らなくなる下限値。固定の整数値で指定し、最大HPに対する割合指定は行わない。
- `ReleaseCondition : HpStopperReleaseCondition` — 解除条件アセット。**未設定(null)ならこの段は無いもの**として扱う。Unityは`[Serializable]`なクラス型フィールドをnullのまま保持しないため`HpStopperSetting`自体のnull判定では「未設定」を表現できず、ScriptableObject参照であるこのフィールドのnull判定を「段の有無」の判定に兼用している。
- `ActivationMessage : string` — HPが初めてこの段の`StopHp`に達した(=発動した)瞬間にプレイヤーへ表示するメッセージ。[HpStopper](HpStopper.md)へ写され、発動確定時に[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)経由で[HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md)へ渡る。
- `ReleaseMessage : string` — 解除された瞬間にプレイヤーへ表示するメッセージ。敵・段ごとに異なる文言を出せるよう、共通の固定文言ではなくここで持たせている。[HpStopper](HpStopper.md)へ写され、解除確定時に[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)経由で[HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md)へ渡る。

## 用途
- [EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`の要素として保持され、Inspectorから編集される。
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が敵の[CharacterStatus](CharacterStatus.md)を組み立てる際に、リスト内で`ReleaseCondition`が設定済みの要素だけを読み取り、それぞれ[HpStopper](HpStopper.md)を生成する(先頭が`CharacterStatus.HpStopper`、残りが`CharacterStatus.HpStopperQueue`)。

## 協働クラス
- [EnemyDataAsset](EnemyDataAsset.md) — `HpStoppers`としてこのクラスのリストを保持する側。
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — `ReleaseCondition`の型。
- [HpStopper](HpStopper.md) — この設定から生成されるランタイム表現。
- [BattleMemberManager](BattleMemberManager.md) — 設定を読み取って[HpStopper](HpStopper.md)へ変換する側。
