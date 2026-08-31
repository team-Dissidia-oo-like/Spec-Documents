---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/StatusEffect/ActiveStatusEffect.cs
---

# ActiveStatusEffect

## 概要
「あるキャラクターに実際に付与されているバフ/デバフ1件」を表すランタイムのイミュータブルに近いエンティティ。マスターデータである[StatusEffectDataAsset](StatusEffectDataAsset.md)そのものではなく、「いつ付与されたか」「残りターン数」という付与インスタンス固有の状態を持つために[StatusEffectManager](StatusEffectManager.md)が生成する(`ActiveStatusEffect.cs:1-16`)。

## フィールド/プロパティ
- `Asset : StatusEffectDataAsset` — 元になったマスターデータへの参照。`get`のみで生成後は差し替え不可。
- `RemainingTurns : int` — 残り持続ターン数。コンストラクタで`Asset.DurationTurns`から初期化され(`ActiveStatusEffect.cs:6`)、[StatusEffectManager](StatusEffectManager.md)が対象キャラの手番終了ごとに`set`でデクリメントする。
- `AppliedOrder : int` — 付与された順序を表す通し番号。`get`のみ。[StatusEffectManager](StatusEffectManager.md)が10枠の空きが無い時に「どれを上書きするか」を決める上書き優先度アルゴリズムの並べ替えキーとして使われる(直近付与ほど大きい値)。
- `Name` / `Frame` — `Asset.Name`/`Asset.Frame`への委譲プロパティ(`ActiveStatusEffect.cs:14-15`)。呼び出し側が`Asset.`を経由せず直接参照できるようにするショートカット。

## 協働クラス
- [StatusEffectDataAsset](StatusEffectDataAsset.md) — `Asset`として保持するマスターデータ。
- [StatusEffectManager](StatusEffectManager.md) — 唯一の生成元であり、`RemainingTurns`の更新・`AppliedOrder`を用いた上書き対象選定を行う。
- [CharacterBuffState](CharacterBuffState.md) — このインスタンスのリストを読み取り専用でラップし、外部への公開ビューとして扱う。
