---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/AttackAttributeReleaseCondition.cs
---

# AttackAttributeReleaseCondition

## 概要
[HpStopperReleaseCondition](HpStopperReleaseCondition.md)を継承した具象クラスで、**指定した属性・攻撃タイプの攻撃を受けたらHPストッパーを解除する**という解除条件を表す。HPストッパーの解除条件を敵ごとに個別記述する際の実装例にあたる([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

`[CreateAssetMenu]`を持ち、Unityエディタのメニューから直接アセットとして新規作成できる。判定材料は[HpStopperAttackInfo](HpStopperAttackInfo.md)が運ぶ`AttributeType`・`AttackType`のみで、他のModelへの依存を持たない。

## フィールド/プロパティ
- `_requireAttribute : bool` — 属性(`AttributeType`)を判定に使うかどうか。
- `_attribute : AttributeType` — `_requireAttribute`が`true`のとき、この属性の攻撃でのみ解除する。
- `_requireAttackType : bool` — 攻撃タイプ(`AttackType`)を判定に使うかどうか。
- `_attackType : AttackType` — `_requireAttackType`が`true`のとき、この攻撃タイプの攻撃でのみ解除する。

「使うかどうか」のboolを別に持つことで、片方だけの指定(例:「攻撃タイプは問わず火属性なら解除」)と、両方を指定したAND判定の両方を1クラスで表現できる。

`AttributeType`には`None`があるため未指定を`None`で表現することもできるが、`AttackType`には該当する値が無い(`Melee`/`Ranged`/`Magic`の3値のみ)。両者で「未指定」の表し方が食い違うとInspectorでの設定時に迷うため、どちらもboolフラグに揃えた。

## 各メソッドの解説
### ShouldRelease(owner, attack) (override)
- 有効化されている条件をすべて満たしたときだけ`true`を返す。`_requireAttribute`・`_requireAttackType`がどちらも`false`(=設定漏れ)の場合は`false`を返し、解除されない。
- 「条件に合う攻撃を1回受けたら解除」という判定であり、回数や累計ダメージ量は数えない。
- `owner`は現状使っていないが、基底クラスのシグネチャに従って受け取る(「自分のHPが一定割合以下のときだけ属性判定を有効にする」といった派生条件で使う余地を残すため)。

```csharp
public override bool ShouldRelease(CharacterStatus owner, HpStopperAttackInfo attack)
{
    // どちらも判定に使わない設定は、意図しない即時解除を避けるため「解除しない」として扱う
    if (!_requireAttribute && !_requireAttackType) return false;
    if (_requireAttribute && attack.Attribute != _attribute) return false;
    if (_requireAttackType && attack.AttackType != _attackType) return false;
    return true;
}
```

## 用途
- HPストッパーを持たせたい敵の[EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`の各段の`ReleaseCondition`にこのアセットを割り当てる。「特定属性の攻撃を当てるまで倒せない敵」というギミックがこれだけで成立する。

## 協働クラス
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 基底クラス。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — 判定材料を運ぶ引数の型。
- [AttributeExclusionReleaseCondition](AttributeExclusionReleaseCondition.md) — 対をなす除外判定側の実装例。
- [CharacterStatus](CharacterStatus.md) — 判定対象。現状このクラスでは参照しない。
- [AbilityDataAsset](AbilityDataAsset.md) — `Attribute`/`AttackType`の元データ。[AbilityExecutor](AbilityExecutor.md)経由で[HpStopperAttackInfo](HpStopperAttackInfo.md)へ写される。
