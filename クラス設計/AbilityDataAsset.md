---
tags: [Battle, MasterSO, 基底クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/AbilityDataAsset.cs
---

# AbilityDataAsset

## 概要
アビリティ(攻撃・スキル)のマスターデータを表すScriptableObject(`[CreateAssetMenu(fileName = "AbilityData", menuName = "Scriptable Objects/AbilityDataAsset")]`、`AbilityDataAsset.cs:5-6`)。多数の具象サブクラス(例: `BuffDispelAndDelayAbilityDataAsset`など)がこれを継承し、`CalculatePower`/`CalculateAttackCount`/`ApplyAdditionalEffect`をオーバーライドしてアビリティごとの固有挙動を表現する基盤クラス。

なお、旧設計メモには「Apply/Removeのペアのvirtualフック」を持つ想定が書かれていたが、実際のコードでは[StatusEffectDataAsset](StatusEffectDataAsset.md)のような`OnApplied`/`OnRemoved`のペアではなく、`CalculateAttackCount`/`CalculatePower`(値算出系)と`ApplyAdditionalEffect`(単一の追加効果フック、対になる解除フックは無い)という異なる形の拡張点になっている。これは、アビリティは「発動して即座に効果を及ぼす」一過性の行為であり、バフ・デバフのような「付与されている状態を後で解除する」ライフサイクルを持たないため。

## フィールド/プロパティ
- `id : string`(`[ReadOnly]`) — `OnValidate`で自動採番されるGuid。公開は`Id`プロパティ経由(`AbilityDataAsset.cs:8-9,37-43`)。他のマスターデータアセットと共通のパターン。
- `Name : string` — アビリティ名。[AbilityMotionState](AbilityMotionState.md)の`AbilityMotionRequest.AbilityName`にそのまま渡る。
- `Power : float` — 基礎威力。`CalculatePower`のデフォルト実装がそのまま返す値。
- `AttackCount : int` — ヒット数。`CalculateAttackCount`のデフォルト実装がそのまま返す値。
- `AttackType : AttackType` / `Attribute : AttributeType` — ダメージ計算時の耐性参照に使われる分類(実際の計算は[AbilityExecutor](AbilityExecutor.md)側)。
- `Target : AbilityTarget` — `Single`/`All`/`SingleAlly`/`AllAlly`の4値enum。対象解決のロジックは[AbilityExecutor](AbilityExecutor.md).`ResolveTargets`が持つ。
- `TriggeredBuffs : BuffDataAsset[]` / `TriggeredDebuffs : DebuffDataAsset[]` — 発動時に誰にどのバフ・デバフを付与するかを宣言的に指定する配列。[BuffDataAsset](BuffDataAsset.md)/[DebuffDataAsset](DebuffDataAsset.md)を直接参照する形で設計されている(条件分岐ロジックではなくデータとして持つ)。
- `MotionStateName : string` — 発動時に再生するAnimatorのstate名。`Animator.Play`で直接指定する想定で、キャラクターごとに同名のstateを用意する運用としている(`AbilityDataAsset.cs:21-22`のコメント)。

## メソッド
- `CalculateAttackCount(IAbilityContext context) : int`(virtual) — デフォルトは`AttackCount`をそのまま返す。`context`([AbilityContext](AbilityContext.md)参照)を使えばバフ・デバフ・特殊パラメータに応じてヒット数を動的に変える具象サブクラスを作れる。
- `CalculatePower(IAbilityContext context) : float`(virtual) — デフォルトは`Power`をそのまま返す。同様に`context`経由でバフ・デバフ・特殊パラメータ・自身のHPなどを読んだ動的な威力計算を可能にする拡張点。
- `ApplyAdditionalEffect(userId, targetId, statusEffectManager, turnOrderCalculator, characters)`(virtual) — ダメージ計算に収まらない追加効果(バフ奪取・デバフ付与・行動順操作など)を発動するためのフック(`AbilityDataAsset.cs:27-35`)。デフォルトは何もしない。具体例は[BuffDispelAndDelayAbilityDataAsset](BuffDispelAndDelayAbilityDataAsset.md)。

## 協働クラス
- [BuffDataAsset](BuffDataAsset.md) / [DebuffDataAsset](DebuffDataAsset.md) — `TriggeredBuffs`/`TriggeredDebuffs`として参照。
- [AbilityContext](AbilityContext.md)(の基底`IAbilityContext`) — `CalculatePower`/`CalculateAttackCount`の引数。
- [StatusEffectManager](StatusEffectManager.md) / `TurnOrderCalculator`(ホワイトリスト対象クラスだが本ファイルの直接の主役ではないため名称のみ) — `ApplyAdditionalEffect`の引数として渡され、サブクラスの副作用実装に使われる。
- [AbilityExecutor](AbilityExecutor.md) — 本アセットの各メソッドを呼び出す実行エンジン。
- `BuffDispelAndDelayAbilityDataAsset`など多数の具象サブクラス([BuffDispelAndDelayAbilityDataAsset](BuffDispelAndDelayAbilityDataAsset.md)のみ本バッチのホワイトリスト対象)。
