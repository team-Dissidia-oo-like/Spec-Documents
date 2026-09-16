---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopperManager.cs
---

# HpStopperManager

## 概要
戦闘中に存在する全ての[HpStopper](HpStopper.md)について、**解除条件をいつ評価するか**を一元的に駆動するModel([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。コンストラクタで[AbilityMotionState](AbilityMotionState.md)と[TurnManager](TurnManager.md)を購読するだけの常駐クラスで、公開メソッド・公開プロパティを持たない。

評価を[CharacterStatus](CharacterStatus.md)自身に持たせなかったのは、解除条件が[StatusEffectManager](StatusEffectManager.md)などの他Modelを必要とするのに対し、[CharacterStatus](CharacterStatus.md)は他システムへの依存を一切持たない純粋な状態保持クラスとして保たれているため。マネージャ参照をそちらへ持ち込まずに済むよう、評価の駆動だけを別クラスへ切り出している。

**VContainerへの登録には注意が必要。** 他のどのクラスからも依存注入されない(公開プロパティを持たない)ため、[BattleLifetimeScope](BattleLifetimeScope.md)で`Register`しただけでは遅延解決により一度もコンストラクタが呼ばれず、購読が張られない。`builder.RegisterBuildCallback(resolver => resolver.Resolve<HpStopperManager>())`で明示的に構築を強制する(`BattlePauseCursorSystem`・[BattleResultManager](BattleResultManager.md)と同じ扱い)。

## フィールド/プロパティ
- `_characters : IReadOnlyList<CharacterStatus>` — コンストラクタで[BattleMemberManager](BattleMemberManager.md).`Characters`から受け取る全キャラクター一覧。評価時に走査する対象。
- `_statusEffectManager : StatusEffectManager` — 解除条件へ引き渡すために保持する既存Model。

## 各メソッドの解説
### コンストラクタ(battleMemberManager, statusEffectManager, turnManager, abilityMotionState)
- `_characters`・`_statusEffectManager`を保持したうえで、以下2つを購読して`EvaluateAll`へつなぐ。
  - `abilityMotionState.OnMotionRequested` — [AbilityExecutor](AbilityExecutor.md).`Execute`はバフ・デバフ付与と`ApplyAdditionalEffect`を済ませてから`RequestMotion`を呼ぶため、この通知は「アビリティの付随効果が反映済み、ダメージはまだHPに未反映」という位置にあたる。ここで評価することで、解除条件のデバフを付与するアビリティが**その同じアビリティのダメージから**解除後の扱いになる。
  - `turnManager.TurnEnded` — ターン経過を条件にする派生クラス向けの定期評価点。[StatusEffectManager](StatusEffectManager.md)が持続ターン減算に使っているのと同じイベント。
- 購読の破棄は行わない。戦闘シーンのLifetimeScopeと寿命が一致する常駐Modelであり、[StatusEffectManager](StatusEffectManager.md)が`TurnEnded`を購読しっぱなしにしているのと同じ扱い。

### EvaluateAll()
- `_characters`を走査し、`HpStopper`がnullでないキャラクターについて`TryRelease(character, _statusEffectManager)`を呼ぶ。
- [HpStopper](HpStopper.md).`TryRelease`は解除済みなら即座に抜けるため、毎ターン・毎アビリティ呼ばれても無駄な評価は解除前の分だけで済む。
- ストッパーを持つ敵は通常1〜数体で、走査コストは無視できる規模のため、対象キャラクターを事前に絞り込むキャッシュは設けていない。

## 用途
- [BattleLifetimeScope](BattleLifetimeScope.md)で`Lifetime.Singleton`として登録され、`RegisterBuildCallback`で構築を強制される。以降は購読を通じて自律的に動作し、他クラスから呼ばれることはない。

## 協働クラス
- [HpStopper](HpStopper.md) — `TryRelease`を呼ぶ対象。
- [CharacterStatus](CharacterStatus.md) — `HpStopper`の保持元であり、走査対象。
- [BattleMemberManager](BattleMemberManager.md) — `Characters`の取得元。
- [StatusEffectManager](StatusEffectManager.md) — 解除条件へ引き渡す依存。
- [AbilityMotionState](AbilityMotionState.md) — `OnMotionRequested`の購読先。
- [TurnManager](TurnManager.md) — `TurnEnded`の購読先。
- [BattleLifetimeScope](BattleLifetimeScope.md) — 登録・構築強制を行うDI設定。
