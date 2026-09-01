---
tags: [Battle, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Battle/Models/System/StatusEffect/CharacterBuffState.cs
---

# CharacterBuffState

## 概要
`ICharacterBuffState`インターフェース(このクラス以外に実装クラスは無く、専用のクラス設計ドキュメントは作成していない — インターフェース自体の役割はここで説明する)の唯一の実装。あるキャラクターが現在持つ[ActiveStatusEffect](ActiveStatusEffect.md)のリストを受け取り、「バフ/デバフを持っているか」「カテゴリ別に何個持っているか」を問い合わせるための読み取り専用ビューを提供する(`CharacterBuffState.cs:4-24`)。

`ICharacterBuffState`が存在する理由は、アビリティの効果量計算コード([AbilityDataAsset](AbilityDataAsset.md).`CalculatePower`など)から「対象は特定のバフ/デバフを持っているか」を安全に参照できるようにするためで、リストへの追加・削除といった変更操作は一切公開しない。[AbilityContext](AbilityContext.md)が`Self`/`Allies`/`Enemies`としてこの型のインスタンスを組み立て、[AbilityDataAsset](AbilityDataAsset.md)側のvirtualメソッドに渡す。

## フィールド/メソッド
- `_activeEffects : IReadOnlyList<ActiveStatusEffect>` — コンストラクタで注入される、対象キャラの[ActiveStatusEffect](ActiveStatusEffect.md)一覧への参照(コピーせず参照を保持するため、元のリストが変化すればこのビューの結果も追従する)。
- `HasBuff(buffId) : bool` / `HasDebuff(debuffId) : bool` — `Asset is BuffDataAsset`(または`DebuffDataAsset`)かつ`Asset.Id == id`が一致する要素の有無を`Any`で判定(`CharacterBuffState.cs:13-14`)。
- `BuffCount` / `DebuffCount : int` — バフ/デバフの型で絞り込んだ件数。
- `CountBuffsByCategory(BuffCategory) : int` / `CountDebuffsByCategory(DebuffCategory) : int` — 型判定に加えて`Category`が一致する件数をカウント(`CharacterBuffState.cs:19-23`)。

## 協働クラス
- [ActiveStatusEffect](ActiveStatusEffect.md) — 参照元のリスト要素。
- [BuffDataAsset](BuffDataAsset.md) / [DebuffDataAsset](DebuffDataAsset.md) — 型判定・`Category`判定の対象。
- [StatusEffectManager](StatusEffectManager.md) — `GetBuffState(characterId)`でこのクラスのインスタンスを生成して返す唯一の生成元。
- [AbilityContext](AbilityContext.md) — `Self`/`Allies`/`Enemies`として複数の`ICharacterBuffState`(実体はこのクラス)を保持し、アビリティ計算コードに渡す。
