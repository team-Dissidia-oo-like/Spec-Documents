---
tags: [Battle, MasterSO]
defined_file: Assets/Project/Scripts/MasterSO/SpecialParameter/SpecialParameterDataAsset.cs
---

# SpecialParameterDataAsset

## 概要
「ボルテージ」のような、バフ・デバフとは別枠のキャラクター固有カウンタ(特殊パラメータ)を定義するマスターデータScriptableObject(`[CreateAssetMenu(fileName = "SpecialParameterData", menuName = "Scriptable Objects/SpecialParameterDataAsset")]`、`SpecialParameterDataAsset.cs:4-5`)。

## フィールド/プロパティ
- `id : string` — `[ReadOnly]`属性付きprivateフィールド。[StatusEffectDataAsset](StatusEffectDataAsset.md)と同じパターンで、`OnValidate`時に未設定なら`Guid.NewGuid()`を自動採番する(`SpecialParameterDataAsset.cs:7,14-20`)。公開は`Id`プロパティ経由。
- `Name : string` — パラメータ名。
- `InitialValue : int` — 初期値。[ActiveSpecialParameter](ActiveSpecialParameter.md)生成時と[SpecialParameterManager](SpecialParameterManager.md).`ResetAll`実行時の値になる。
- `MaxValue : int` — 上限値。[SpecialParameterManager](SpecialParameterManager.md).`Increment`のクランプ上限として使われる(下限は0固定)。

## 協働クラス
- [ActiveSpecialParameter](ActiveSpecialParameter.md) — このアセットを`Asset`として保持するランタイムインスタンス。
- [SpecialParameterManager](SpecialParameterManager.md) — `Register`/`GetValue`/`Increment`/`ResetAll`で本アセットを介した値の管理を行う。
- [AbilityContext](AbilityContext.md) — `GetSelfSpecialParameterValue(SpecialParameterDataAsset)`の引数として使われる。
