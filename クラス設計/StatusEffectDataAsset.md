---
tags: [Battle, MasterSO, 基底クラス]
defined_file: Assets/Project/Scripts/MasterSO/StatusEffect/StatusEffectDataAsset.cs
---

# StatusEffectDataAsset

## 概要
バフ・デバフのマスターデータを表す抽象ScriptableObject基底クラス。[BuffDataAsset](BuffDataAsset.md)/[DebuffDataAsset](DebuffDataAsset.md)がこれを継承し、実際にアセットとして作成されるのは両サブクラス側(`[CreateAssetMenu]`は付いていない)。

## フィールド/プロパティ
- `id : string` — `[ReadOnly]`属性付きprivateフィールド。`OnValidate`で未設定なら`Guid.NewGuid()`を自動採番し、以後は読み取り専用(`StatusEffectDataAsset.cs:6,23-29`)。公開は`Id`プロパティ経由。
- `Name : string` — 効果名。[StatusEffectManager](StatusEffectManager.md)の同名効果上書き判定(`TryApply`)はこの`Name`の一致で行う。
- `DurationTurns : int` — 付与時の初期持続ターン数。[ActiveStatusEffect](ActiveStatusEffect.md)のコンストラクタでそのまま`RemainingTurns`に写される。
- `Frame : EffectFrame` — `None`/`Silver`/`Gold`の3値enum。1キャラ10枠が埋まった際にどれを上書きするかという優先度を決める鍵で、詳細アルゴリズムは[StatusEffectManager](StatusEffectManager.md)側に実装されている。

## メソッド
### OnApplied(target, statusEffectManager) / OnRemoved(target, statusEffectManager) (virtual)
- 効果が付与/解除された瞬間に発生するゲームプレイ上の副作用を差し込むためのフック(`StatusEffectDataAsset.cs:13-21`)。デフォルト実装は何もしない。
- `target`は[StatusEffectManager](StatusEffectManager.md)側が`characterId`から[CharacterStatus](CharacterStatus.md)を解決できなかった場合`null`になりうる点に注意(呼び出し側では`null`チェックして使う)。
- No.94で追加されたフックで、[AbilityDataAsset](AbilityDataAsset.md)の`ApplyAdditionalEffect`と同様、基底クラスに素の処理を書かずサブクラスごとの副作用をオーバーライドで表現する設計パターンを踏襲している。
- 具体例: `MutuallyExclusiveBuffDataAsset`/`MutuallyExclusiveDebuffDataAsset`(ホワイトリスト外の具象アセットだがこのフックの典型使用例なので触れておく)は`OnApplied`をオーバーライドし、付与された瞬間に指定された競合バフ/デバフを[StatusEffectManager](StatusEffectManager.md)の`TryRemoveEffect`で対象から強制的に取り除く(例: 青龍の加護⇔濡烏の加護)。

## 協働クラス
- [BuffDataAsset](BuffDataAsset.md) / [DebuffDataAsset](DebuffDataAsset.md) — 実際にインスタンス化される具象サブクラス。
- [ActiveStatusEffect](ActiveStatusEffect.md) — このアセットを`Asset`として保持する、実際に付与された効果のランタイム表現。
- [StatusEffectManager](StatusEffectManager.md) — `OnApplied`/`OnRemoved`の呼び出し元であり、`Frame`を用いた枠上書きアルゴリズムの実装元。
