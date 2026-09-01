---
tags: [Battle, MasterSO, 基底クラス, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/BuffDataAsset.cs
---

# BuffDataAsset

## 概要
[StatusEffectDataAsset](StatusEffectDataAsset.md)を継承した、バフのマスターデータScriptableObject。`[CreateAssetMenu(fileName = "BuffData", menuName = "Scriptable Objects/BuffDataAsset")]`によりアセットとして新規作成できる(`BuffDataAsset.cs:3-4`)。

## フィールド/プロパティ
- `Category : BuffCategory` — 追加の分類フィールド。`Other`/`Cover`の2値enum(`BuffCategory.cs`)。
- 基底クラス由来の`Id`/`Name`/`DurationTurns`/`Frame`/`OnApplied`/`OnRemoved`はすべてそのまま継承。

## 用途
- [CharacterBuffState](CharacterBuffState.md).`CountBuffsByCategory(BuffCategory)`が`Category`単位でのバフ集計に利用する(例: 「かばう」系バフの重複数を数える等、`Cover`カテゴリが該当)。
- [StatusEffectManager](StatusEffectManager.md)は`e.Asset is BuffDataAsset`という型判定で、保持している効果一覧からバフのみを抽出する箇所が複数ある(`TryRemoveOneBuff`/`TryTransferOneBuff`/`TransferAllBuffs`など)。

## 協働クラス
- [StatusEffectDataAsset](StatusEffectDataAsset.md) — 基底クラス。
- [DebuffDataAsset](DebuffDataAsset.md) — 対をなすデバフ側のマスターデータ。
- [CharacterBuffState](CharacterBuffState.md) / [StatusEffectManager](StatusEffectManager.md) — バフかどうかの型判定・カテゴリ集計を行う側。
