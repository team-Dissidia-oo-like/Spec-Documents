---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/MutuallyExclusiveDebuffDataAsset.cs
---

# MutuallyExclusiveDebuffDataAsset

## 概要
[DebuffDataAsset](DebuffDataAsset.md)を継承し、`ConflictingDebuff`に指定した別の`DebuffDataAsset`を保持する。付与された瞬間に、対象が既に持つ`ConflictingDebuff`を強制的に取り除く「相互排他デバフ」を表す(例: 青龍の威圧⇔濡鳥の怨念。双方に相手を設定することで相互に打ち消し合う)。

`OnApplied`のみをoverrideし、`OnRemoved`は基底のまま(何もしない、解除時に特別な副作用は無い)。

## フィールド/プロパティ
- `ConflictingDebuff : DebuffDataAsset` — 付与時に対象から強制除去する対象のデバフ。

## 各メソッドの解説

### OnApplied
- `target`と`ConflictingDebuff`が両方nullでなければ、`statusEffectManager.TryRemoveEffect(target.Id, ConflictingDebuff)`を呼び出し、対象が保持している`ConflictingDebuff`を強制的に取り除く。
- [StatusEffectManager](StatusEffectManager.md).`TryApply`が、このアセットを対象に新規付与または上書き付与を行った直後に呼ぶ。
- 引数
  - target: 効果の付与対象`CharacterStatus`。nullの場合は何も行わない。
  - statusEffectManager: `ConflictingDebuff`の除去(`TryRemoveEffect`呼び出し)に使う、呼び出し元の[StatusEffectManager](StatusEffectManager.md)インスタンス自身。

## 用途
- 「青龍の威圧」「濡鳥の怨念」のように、互いを`ConflictingDebuff`に設定した2つのアセットを用意することで、後から付与された側が先に付与されていた側を打ち消す相互排他関係を表現する。

## 協働クラス
- [DebuffDataAsset](DebuffDataAsset.md) — 基底クラス。
- [StatusEffectManager](StatusEffectManager.md) — `TryApply`経由でこの`OnApplied`を呼び出し、`ConflictingDebuff`の除去も受け持つ側。
