---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/StatusSwapAbilityDataAsset.cs
---

# StatusSwapAbilityDataAsset

## 概要
[AbilityDataAsset](AbilityDataAsset.md)を継承し、対象が持つバフを全て使用者のものにし、使用者が持つデバフを全て対象へ付与する追加効果を持つアビリティ(例: EX-ミラージュスワップ)。`[CreateAssetMenu(fileName = "StatusSwapAbilityData", menuName = "Scriptable Objects/Ability/StatusSwapAbilityDataAsset")]`でアセット化できる。

`ApplyAdditionalEffect`のみをoverrideし、`statusEffectManager.TransferAllBuffs`と`TransferAllDebuffs`を1回ずつ呼び出す処理を追加する。ダメージ計算自体は[AbilityDataAsset](AbilityDataAsset.md)のデフォルト実装をそのまま使う。固有フィールドは持たない。

## 各メソッドの解説

### ApplyAdditionalEffect
- [AbilityDataAsset](AbilityDataAsset.md)の`ApplyAdditionalEffect`をoverrideし、対象の全バフを使用者へ、使用者の全デバフを対象へ、それぞれ移し替える(`statusEffectManager.TransferAllBuffs(targetId, userId)` / `TransferAllDebuffs(userId, targetId)`)。
- [AbilityExecutor](AbilityExecutor.md).`Execute`が対象へのダメージ適用と`TriggeredDebuffs`の付与を終えた直後、対象1体ごとに1回呼ばれる。
- 引数
  - userId: `TransferAllBuffs`の移し替え先(バフを受け取る側)、および`TransferAllDebuffs`の移し替え元(デバフを渡す側)として渡すId。
  - targetId: `TransferAllBuffs`の移し替え元(バフを奪われる側)、および`TransferAllDebuffs`の移し替え先(デバフを受け取る側)として渡すId。
  - statusEffectManager: `TransferAllBuffs`/`TransferAllDebuffs`呼び出しに使うバフ・デバフ管理マネージャー。
  - turnOrderCalculator: このオーバーライドでは未使用。
  - characters: このオーバーライドでは未使用。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 基底クラス。`ApplyAdditionalEffect`をオーバーライド。
- [StatusEffectManager](StatusEffectManager.md) — `TransferAllBuffs`/`TransferAllDebuffs`の呼び出し先。
- [AbilityExecutor](AbilityExecutor.md) — `ApplyAdditionalEffect`の呼び出し元。
