---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/VoltageScaledSelfDamageAbilityDataAsset.cs
---

# VoltageScaledSelfDamageAbilityDataAsset

## 概要
[AbilityDataAsset](AbilityDataAsset.md)を継承し、対象へのダメージではなく使用者自身のHPに、ボルテージ(特殊パラメータ)の段階に比例した割合ダメージを与えるアビリティ(例: EX-グラビティ)。`[CreateAssetMenu(fileName = "VoltageScaledSelfDamageAbilityData", menuName = "Scriptable Objects/Ability/VoltageScaledSelfDamageAbilityDataAsset")]`でアセット化できる。

`CalculatePower`のみをoverrideし、固定のPower値の代わりに「自身の現在HP × ボルテージ値に応じた割合」を返すよう計算式を差し替える。参照する[SpecialParameterDataAsset](SpecialParameterDataAsset.md)は`Voltage`フィールドで指定し、割合の係数は`Multiplier`フィールドで調整する。

## フィールド/プロパティ
- `Voltage : SpecialParameterDataAsset` — 参照するボルテージの特殊パラメータ定義。
- `Multiplier : float`(デフォルト1.5) — 割合ダメージ計算の係数。コード上のコメントによれば、係数はNotion側で未確定のため暫定値としており、ゲームバランス調整で変更予定。

## 各メソッドの解説

### CalculatePower
- [AbilityDataAsset](AbilityDataAsset.md)の`CalculatePower`をoverrideし、固定のPower値ではなく「自身の現在HP × (ボルテージ値 × 10 × `Multiplier`) / 100」で算出した値を返す。
- [AbilityExecutor](AbilityExecutor.md).`Execute`の冒頭で、このアビリティ1発あたりの威力値を決定するために1回呼ばれる。
- 引数
  - context: `context.GetSelfSpecialParameterValue(Voltage)`で使用者のボルテージ現在値を、`context.GetSelfCurrentHp()`で使用者の現在HPを、それぞれ取得するために使う`IAbilityContext`([AbilityContext](AbilityContext.md)参照)。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 基底クラス。`CalculatePower`をオーバーライド。
- [SpecialParameterDataAsset](SpecialParameterDataAsset.md) — `Voltage`の型。
- [AbilityContext](AbilityContext.md)(の基底`IAbilityContext`) — `CalculatePower`の引数。ボルテージ値・自身の現在HPの参照元。
- [AbilityExecutor](AbilityExecutor.md) — `CalculatePower`の呼び出し元。
