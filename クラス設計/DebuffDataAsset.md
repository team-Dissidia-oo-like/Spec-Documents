---
tags: [Battle, MasterSO, 基底クラス, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/DebuffDataAsset.cs
---

# DebuffDataAsset

## 概要
[StatusEffectDataAsset](StatusEffectDataAsset.md)を継承した、デバフのマスターデータScriptableObject。`[CreateAssetMenu(fileName = "DebuffData", menuName = "Scriptable Objects/DebuffDataAsset")]`によりアセットとして新規作成できる(`DebuffDataAsset.cs:3-4`)。

## フィールド/プロパティ
- `Category : DebuffCategory` — 追加の分類フィールド。`AttackDown`/`DefenseDown`/`SpeedDown`/`Other`/`Trap`の5値enum(`DebuffCategory.cs`)。[BuffDataAsset](BuffDataAsset.md)の`BuffCategory`(2値)より種類が多い。
- 基底クラス由来の`Id`/`Name`/`DurationTurns`/`Frame`/`OnApplied`/`OnRemoved`はすべてそのまま継承。

## 用途
- [CharacterBuffState](CharacterBuffState.md).`CountDebuffsByCategory(DebuffCategory)`が`Category`単位でのデバフ集計に利用する(例: 攻撃力低下系デバフの重複数など)。
- [StatusEffectManager](StatusEffectManager.md)は`e.Asset is DebuffDataAsset`という型判定で保持効果一覧からデバフのみを抽出する(`TransferAllDebuffs`など)。

## 協働クラス
- [StatusEffectDataAsset](StatusEffectDataAsset.md) — 基底クラス。
- [BuffDataAsset](BuffDataAsset.md) — 対をなすバフ側のマスターデータ。
- [CharacterBuffState](CharacterBuffState.md) / [StatusEffectManager](StatusEffectManager.md) — デバフかどうかの型判定・カテゴリ集計を行う側。
