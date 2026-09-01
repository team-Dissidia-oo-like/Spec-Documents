---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/VoltageTieredAbilityDataAsset.cs
---

# VoltageTieredAbilityDataAsset

## 概要
[AbilityDataAsset](AbilityDataAsset.md)を継承し、ボルテージ(特殊パラメータ)の段階に応じて攻撃回数(ヒット数)が変化するアビリティ(例: 薙ぎ払い、連続切り)。`[CreateAssetMenu(fileName = "VoltageTieredAbilityData", menuName = "Scriptable Objects/Ability/VoltageTieredAbilityDataAsset")]`でアセット化できる。

`MinVoltage`と`AttackCount`の組である`Tier`構造体(同一ファイル内に`[Serializable]`で定義)の配列`Tiers`を保持し、`CalculateAttackCount`のみをoverrideして現在のボルテージ値が`MinVoltage`以上である`Tiers`を配列の先頭から順に見ていき、最後に条件を満たした`Tier`の`AttackCount`を返すよう計算式を差し替える。条件を満たす`Tier`が1つもない場合は基底クラス由来の`AttackCount`フィールドの値をそのまま返す。

## フィールド/プロパティ
- `Voltage : SpecialParameterDataAsset` — 参照するボルテージの特殊パラメータ定義。
- `Tiers : Tier[]` — `MinVoltage`(しきい値)と`AttackCount`(その段階での攻撃回数)の組の配列。
- `Tier`(struct、`[Serializable]`) — `MinVoltage : int` / `AttackCount : int`の2フィールドのみを持つ入れ子構造体。

## 各メソッドの解説

### CalculateAttackCount
- [AbilityDataAsset](AbilityDataAsset.md)の`CalculateAttackCount`をoverrideし、`Tiers`配列を先頭から順に走査して現在のボルテージ値が`MinVoltage`以上である`Tier`が見つかるたびに`result`を更新し、最終的に`result`をそのまま返す(配列順で最後に条件を満たした`Tier`の`AttackCount`が採用される)。条件を満たす`Tier`が1つもなければ基底クラスの`AttackCount`フィールドの値を返す。
- [AbilityExecutor](AbilityExecutor.md).`Execute`の冒頭で、このアビリティの攻撃回数を決定するために1回呼ばれる。
- 引数
  - context: `context.GetSelfSpecialParameterValue(Voltage)`で使用者のボルテージ現在値を取得するために使う`IAbilityContext`([AbilityContext](AbilityContext.md)参照)。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 基底クラス。`CalculateAttackCount`をオーバーライド。
- [SpecialParameterDataAsset](SpecialParameterDataAsset.md) — `Voltage`の型。
- [AbilityContext](AbilityContext.md)(の基底`IAbilityContext`) — `CalculateAttackCount`の引数。ボルテージ値の参照元。
- [AbilityExecutor](AbilityExecutor.md) — `CalculateAttackCount`の呼び出し元。
- [VoltageScaledSelfDamageAbilityDataAsset](VoltageScaledSelfDamageAbilityDataAsset.md) — 同じくボルテージ値を参照する同系統のアビリティ。
