---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/MutuallyExclusiveBuffDataAsset.cs
---

# MutuallyExclusiveBuffDataAsset

## 概要
[BuffDataAsset](BuffDataAsset.md)を継承し、`ConflictingBuff`に指定した別の`BuffDataAsset`を保持する。付与された瞬間に、対象が既に持つ`ConflictingBuff`を強制的に取り除く「相互排他バフ」を表す(例: 青龍の加護⇔濡烏の加護。双方に相手を設定することで相互に打ち消し合う)。

`OnApplied`のみをoverrideし、`OnRemoved`は基底のまま(何もしない、解除時に特別な副作用は無い)。[MutuallyExclusiveDebuffDataAsset](MutuallyExclusiveDebuffDataAsset.md)のバフ版に相当する。

## フィールド/プロパティ
- `ConflictingBuff : BuffDataAsset` — 付与時に対象から強制除去する対象のバフ。

## 各メソッドの解説

### OnApplied
- `target`と`ConflictingBuff`が両方`null`でなければ、`statusEffectManager.TryRemoveEffect(target.Id, ConflictingBuff)`を呼び出し、対象が保持している`ConflictingBuff`を強制的に取り除く。
- [StatusEffectManager](StatusEffectManager.md).`TryApply`が、このアセットを対象に新規付与または上書き付与を行った直後に呼ぶ。
- 引数
  - target: 効果の付与対象`CharacterStatus`。`null`の場合は何も行わない。
  - statusEffectManager: `ConflictingBuff`の除去(`TryRemoveEffect`呼び出し)に使う、呼び出し元の[StatusEffectManager](StatusEffectManager.md)インスタンス自身。

## 協働クラス
- [BuffDataAsset](BuffDataAsset.md) — 基底クラス。
- [StatusEffectManager](StatusEffectManager.md) — `TryApply`経由でこの`OnApplied`を呼び出し、`ConflictingBuff`の除去も受け持つ側。
- [MutuallyExclusiveDebuffDataAsset](MutuallyExclusiveDebuffDataAsset.md) — 同じ設計パターンのデバフ版。
