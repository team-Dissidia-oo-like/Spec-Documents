---
tags: [Battle, MasterSO, 基底クラス]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/HpStopperReleaseCondition.cs
---

# HpStopperReleaseCondition

## 概要
敵ギミック「HPストッパー」の**解除条件**を表す抽象ScriptableObject基底クラス。HPストッパーの仕組みのうち、敵ごとに内容が変わる部分がこの解除条件であり、それを差し替え可能な単位として切り出したもの([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

`[CreateAssetMenu]`は付けず、実際にアセットとして作成されるのは[AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md)(一致判定)・[AttributeExclusionReleaseCondition](AttributeExclusionReleaseCondition.md)(除外判定)などの派生クラス側のみ。この方針は[StatusEffectDataAsset](StatusEffectDataAsset.md)と同じ。

ScriptableObjectとして切り出しているため、同じ解除条件(例:「火属性の攻撃を受けたら解除」)を複数の敵の[EnemyDataAsset](EnemyDataAsset.md)から使い回せる。

## 各メソッドの解説
### ShouldRelease(owner, attack) (abstract)
- 受けた攻撃の情報を見て、解除条件を満たしていれば`true`を返す。状態の書き換えは行わない純粋な判定メソッドとして設計しており、実際に解除予約を立てるかどうかの制御は[HpStopper](HpStopper.md)側が持つ。
- [HpStopperManager](HpStopperManager.md)経由で、ストッパーを持つ敵が攻撃対象に含まれるアビリティが実行されるたびに呼ばれる。解除済み(`IsReleased`)のストッパーに対しては呼ばれない。
- 同じ攻撃に対して何度評価しても結果が変わらないよう、実装側は副作用を持たせないこと。
- 引数
  - `owner : CharacterStatus`: このストッパーを持っているキャラクター(=攻撃を受けた側)。
  - `attack : HpStopperAttackInfo`: 受けた攻撃の`AttributeType`・`AttackType`。

[AbilityDataAsset](AbilityDataAsset.md)そのものではなく[HpStopperAttackInfo](HpStopperAttackInfo.md)を渡しているのは、解除条件が参照してよい情報を属性2つに絞り、威力・対象種別・付随効果といった無関係な情報へ手が届かないようにするため。条件側が別の情報を必要とした時点で[HpStopperAttackInfo](HpStopperAttackInfo.md)にフィールドを足す方針とした。

バフ・デバフの付与状況は参照しない(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで、判定軸を受けた攻撃の属性に決定した)。そのため[StatusEffectManager](StatusEffectManager.md)への依存は持たない。

## 用途
- [EnemyDataAsset](EnemyDataAsset.md).`HpStopper`([HpStopperSetting](HpStopperSetting.md))の`ReleaseCondition`フィールドから参照される。ここが未設定(null)なら、その敵にはHPストッパーが無いものとして扱われる。
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[HpStopper](HpStopper.md)を生成する際にそのまま渡され、以降は[HpStopper](HpStopper.md)が保持する。

## 協働クラス
- [AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md) — 実際にインスタンス化される具象サブクラスの実装例(一致判定)。
- [AttributeExclusionReleaseCondition](AttributeExclusionReleaseCondition.md) — 実際にインスタンス化される具象サブクラスの実装例(除外判定)。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — 判定材料として受け取る引数の型。
- [HpStopper](HpStopper.md) — このアセットを保持し、被弾時に`ShouldRelease`を呼ぶランタイム表現。
- [HpStopperSetting](HpStopperSetting.md) — [EnemyDataAsset](EnemyDataAsset.md)上でこのアセットへの参照を保持する設定クラス。
- [HpStopperManager](HpStopperManager.md) — 評価タイミングを駆動する側。
