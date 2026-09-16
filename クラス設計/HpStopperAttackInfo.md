---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopperAttackInfo.cs
---

# HpStopperAttackInfo

## 概要
HPストッパーの解除条件に渡す「受けた攻撃の情報」を表す`readonly struct`。保持するのは`AttributeType`と`AttackType`の2つだけ([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

[HpStopperReleaseCondition](HpStopperReleaseCondition.md).`ShouldRelease`の第2引数として渡される。[AbilityDataAsset](AbilityDataAsset.md)そのものを渡さずこの型を挟んでいるのは、解除条件が参照してよい情報を属性2つに絞り、威力・攻撃回数・対象種別・付随効果といった無関係な情報へ手が届かないようにするため。条件側が別の情報を必要とした時点で、ここにフィールドを足して引き渡す。

値は[AbilityMotionState](AbilityMotionState.md)の`AbilityMotionRequest`が運ぶ`Attribute`/`AttackType`から[HpStopperManager](HpStopperManager.md)が組み立てる。

## フィールド/プロパティ
- `Attribute : AttributeType` — 受けた攻撃の属性(`None`/`Fire`/`Water`/…)。
- `AttackType : AttackType` — 受けた攻撃のタイプ(`Melee`/`Ranged`/`Magic`)。

## 用途
- [HpStopperManager](HpStopperManager.md)が`AbilityMotionRequest`から組み立て、[HpStopper](HpStopper.md).`MarkPendingReleaseIfSatisfied`へ渡す。
- [HpStopper](HpStopper.md)がそのまま[HpStopperReleaseCondition](HpStopperReleaseCondition.md).`ShouldRelease`へ引き渡す。

## 協働クラス
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — この型を引数として受け取る側。
- [AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md) — 実際に両フィールドを判定に使う具象条件。
- [HpStopperManager](HpStopperManager.md) — この型を組み立てる側。
- [AbilityMotionState](AbilityMotionState.md) — 値の供給元(`AbilityMotionRequest`)。
