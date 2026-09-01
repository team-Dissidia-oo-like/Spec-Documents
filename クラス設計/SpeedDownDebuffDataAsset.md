---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/SpeedDownDebuffDataAsset.cs
---

# SpeedDownDebuffDataAsset

## 概要
[DebuffDataAsset](DebuffDataAsset.md)を継承し、付与中は対象の`Speed`を固定値`Amount`(デフォルト5)だけ下げる「素早さダウン」デバフを表す具象データ型。`[CreateAssetMenu(fileName = "SpeedDownDebuffData", menuName = "Scriptable Objects/StatusEffect/SpeedDownDebuffDataAsset")]`でアセット化できる。

`OnApplied`/`OnRemoved`をoverrideし、付与時に`target.Speed`を減算、解除時に同じ量を加算して元に戻す、対称的な処理のみを行う。[AttackDownDebuffDataAsset](AttackDownDebuffDataAsset.md)/[DefenseDownDebuffDataAsset](DefenseDownDebuffDataAsset.md)と対になる、対象ステータスが`Speed`である以外は同一の実装。

## フィールド/プロパティ
- `Amount : float`(デフォルト5) — 付与中に`Speed`から減算する量。

## 各メソッドの解説

### OnApplied
- `target`が`null`でなければ、`target.Speed`を`Amount`分減算する。
- [StatusEffectManager](StatusEffectManager.md).`TryApply`が、このアセットを対象に新規付与または上書き付与を行った直後に呼ぶ。
- 引数
  - target: 効果の付与対象`CharacterStatus`。`characterId`から解決できなかった場合は`null`。
  - statusEffectManager: 呼び出し元の[StatusEffectManager](StatusEffectManager.md)インスタンス自身。このクラスでは未使用。

### OnRemoved
- `target`が`null`でなければ、`target.Speed`を`Amount`分加算し、`OnApplied`で下げた分を元に戻す。
- [StatusEffectManager](StatusEffectManager.md)内の各種除去処理(持続ターン切れによる`HandleTurnEnded`、同名上書き・枠満杯時の上書きを含む`TryApply`、`Remove`/`TryRemoveEffect`/`TryRemoveOneBuff`/`TryTransferOneBuff`/`TransferAll`など)から、この効果が対象から取り除かれるタイミングで呼ばれる。
- 引数
  - target: 効果の解除対象`CharacterStatus`。`characterId`から解決できなかった場合は`null`。
  - statusEffectManager: 呼び出し元の[StatusEffectManager](StatusEffectManager.md)インスタンス自身。このクラスでは未使用。

## 協働クラス
- [DebuffDataAsset](DebuffDataAsset.md) — 基底クラス。
- [StatusEffectManager](StatusEffectManager.md) — `OnApplied`/`OnRemoved`の呼び出し元。
- [CharacterStatus](CharacterStatus.md) — `Speed`を増減される対象。
- [AttackDownDebuffDataAsset](AttackDownDebuffDataAsset.md) / [DefenseDownDebuffDataAsset](DefenseDownDebuffDataAsset.md) — 対象ステータスが異なる同系統のデバフ。
