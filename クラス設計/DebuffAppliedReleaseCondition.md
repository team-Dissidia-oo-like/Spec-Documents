---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/DebuffAppliedReleaseCondition.cs
---

# DebuffAppliedReleaseCondition

## 概要
[HpStopperReleaseCondition](HpStopperReleaseCondition.md)を継承した具象クラスで、**指定したデバフが対象に付与されていればHPストッパーを解除する**という解除条件を表す。HPストッパーの解除条件を敵ごとに個別記述する際の実装例にあたる([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

`[CreateAssetMenu]`を持ち、Unityエディタのメニューから直接アセットとして新規作成できる。既存の[StatusEffectManager](StatusEffectManager.md)が持つ付与状況の問い合わせAPIをそのまま使うだけで完結するため、この機能のために新たなデバフ管理の仕組みは追加していない。

## フィールド/プロパティ
- `_requiredDebuff : DebuffDataAsset` — このデバフが対象に付与された時点でストッパーを解除する。未設定(null)の場合は常に`false`を返し、ストッパーは解除されない。

## 各メソッドの解説
### ShouldRelease(owner, statusEffectManager) (override)
- `statusEffectManager.GetBuffState(owner.Id)`で`ICharacterBuffState`を取得し、`HasDebuff(_requiredDebuff.Id)`の結果をそのまま返す。
- `_requiredDebuff`が未設定なら`false`を返して抜ける。アセット作成直後など参照が埋まっていない状態で`NullReferenceException`を出さないための防御で、[AbilityExecutor](AbilityExecutor.md)が`TriggeredBuffs`/`TriggeredDebuffs`のnullを空配列として扱っているのと同じ考え方。
- 判定は付与の**有無**のみを見るため、デバフが持続ターン切れで剥がれても既に解除済みのストッパーは戻らない([HpStopper](HpStopper.md).`IsReleased`は一度trueになったら戻らない)。

```csharp
public override bool ShouldRelease(CharacterStatus owner, StatusEffectManager statusEffectManager)
{
    if (_requiredDebuff == null) return false;
    return statusEffectManager.GetBuffState(owner.Id).HasDebuff(_requiredDebuff.Id);
}
```

## 用途
- HPストッパーを持たせたい敵の[EnemyDataAsset](EnemyDataAsset.md).`HpStopper.ReleaseCondition`にこのアセットを割り当てる。「このデバフを入れるまで倒せない敵」というギミックがこれだけで成立する。

## 協働クラス
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 基底クラス。
- [StatusEffectManager](StatusEffectManager.md) — `GetBuffState`でデバフ付与状況を問い合わせる先。
- [DebuffDataAsset](DebuffDataAsset.md) — `_requiredDebuff`の型。`Id`で同一性を判定する。
- [CharacterStatus](CharacterStatus.md) — 判定対象。`Id`のみを使う。
