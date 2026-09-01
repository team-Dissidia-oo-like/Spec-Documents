---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/BuffStealAbilityDataAsset.cs
---

# BuffStealAbilityDataAsset

## 概要
[AbilityDataAsset](AbilityDataAsset.md)を継承し、対象のバフを1つ奪って使用者に付与する追加効果を持つアビリティ(例: 1-スティールショット)。`[CreateAssetMenu(fileName = "BuffStealAbilityData", menuName = "Scriptable Objects/Ability/BuffStealAbilityDataAsset")]`でアセット化できる。

`ApplyAdditionalEffect`のみをoverrideし、`statusEffectManager.TryTransferOneBuff`を1回呼び出すだけの処理を追加する。ダメージ計算自体は[AbilityDataAsset](AbilityDataAsset.md)のデフォルト実装をそのまま使う。固有フィールドは持たない。

## 各メソッドの解説

### ApplyAdditionalEffect
- [AbilityDataAsset](AbilityDataAsset.md)の`ApplyAdditionalEffect`をoverrideし、対象が持つバフを1つ使用者へ移し替える(`statusEffectManager.TryTransferOneBuff(targetId, userId)`)。
- [AbilityExecutor](AbilityExecutor.md).`Execute`が対象へのダメージ適用と`TriggeredDebuffs`の付与を終えた直後、対象1体ごとに1回呼ばれる。
- 引数
  - userId: `statusEffectManager.TryTransferOneBuff`の移し替え先(バフを受け取る側)として渡すId。
  - targetId: `statusEffectManager.TryTransferOneBuff`の移し替え元(バフを奪われる側)として渡すId。
  - statusEffectManager: `TryTransferOneBuff`呼び出しに使うバフ管理マネージャー。
  - turnOrderCalculator: このオーバーライドでは未使用。
  - characters: このオーバーライドでは未使用。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 基底クラス。`ApplyAdditionalEffect`をオーバーライド。
- [StatusEffectManager](StatusEffectManager.md) — `TryTransferOneBuff`の呼び出し先。
- [AbilityExecutor](AbilityExecutor.md) — `ApplyAdditionalEffect`の呼び出し元。
