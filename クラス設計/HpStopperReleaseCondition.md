---
tags: [Battle, MasterSO, 基底クラス]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/HpStopperReleaseCondition.cs
---

# HpStopperReleaseCondition

## 概要
敵ギミック「HPストッパー」の**解除条件**を表す抽象ScriptableObject基底クラス。HPストッパーの仕組みのうち、敵ごとに内容が変わる唯一の部分がこの解除条件であり、それを差し替え可能な単位として切り出したもの([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

`[CreateAssetMenu]`は付けず、実際にアセットとして作成されるのは[DebuffAppliedReleaseCondition](DebuffAppliedReleaseCondition.md)などの派生クラス側のみ。この方針は[StatusEffectDataAsset](StatusEffectDataAsset.md)と同じ。

ScriptableObjectとして切り出しているため、同じ解除条件(例:「特定のデバフを付けたら解除」)を複数の敵の[EnemyDataAsset](EnemyDataAsset.md)から使い回せる。

## 各メソッドの解説
### ShouldRelease(owner, statusEffectManager) (abstract)
- 解除条件を満たしていれば`true`を返す。状態の書き換えは行わない純粋な判定メソッドとして設計しており、実際に解除するかどうかの制御は[HpStopper](HpStopper.md).`TryRelease`側が持つ。
- [HpStopperManager](HpStopperManager.md)が解除判定タイミング(アビリティのモーション要求時・手番終了時)ごとに呼ぶ。解除済みのストッパーに対しては呼ばれない。
- 同じ条件が何度も評価されうるため、実装側は副作用を持たせないこと。
- 引数
  - `owner : CharacterStatus`: このストッパーを持っているキャラクター(=解除条件の判定対象)。
  - `statusEffectManager : StatusEffectManager`: バフ・デバフの付与状況を参照するための既存Model。`GetBuffState(owner.Id)`で`ICharacterBuffState`を取得できる。

依存をコンテキストオブジェクトにまとめず引数で直接渡しているのは、[StatusEffectDataAsset](StatusEffectDataAsset.md).`OnApplied(target, statusEffectManager)`と形を揃えるため。条件側が別のModel(ターン数など)を必要とした時点で引数を追加する方針とした。

## 用途
- [EnemyDataAsset](EnemyDataAsset.md).`HpStopper`([HpStopperSetting](HpStopperSetting.md))の`ReleaseCondition`フィールドから参照される。ここが未設定(null)なら、その敵にはHPストッパーが無いものとして扱われる。
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[HpStopper](HpStopper.md)を生成する際にそのまま渡され、以降は[HpStopper](HpStopper.md)が保持する。

## 協働クラス
- [DebuffAppliedReleaseCondition](DebuffAppliedReleaseCondition.md) — 実際にインスタンス化される具象サブクラスの実装例。
- [HpStopper](HpStopper.md) — このアセットを保持し、`TryRelease`から`ShouldRelease`を呼ぶランタイム表現。
- [HpStopperSetting](HpStopperSetting.md) — [EnemyDataAsset](EnemyDataAsset.md)上でこのアセットへの参照を保持する設定クラス。
- [HpStopperManager](HpStopperManager.md) — 評価タイミングを駆動し、`statusEffectManager`を引き渡す側。
- [StatusEffectManager](StatusEffectManager.md) — 引数として受け取る、バフ・デバフ状態の参照先。
