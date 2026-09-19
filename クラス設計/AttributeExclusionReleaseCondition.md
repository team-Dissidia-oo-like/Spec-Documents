---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Gimmick/AttributeExclusionReleaseCondition.cs
---

# AttributeExclusionReleaseCondition

## 概要
[HpStopperReleaseCondition](HpStopperReleaseCondition.md)を継承した具象クラスで、**除外リストに含まれない属性の攻撃を受けたらHPストッパーを解除する**という解除条件を表す([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。検証時のフィードバック(「水属性と無属性以外の攻撃で解除したい」)を受けて追加された。

[AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md)(指定した属性・攻撃タイプに一致したら解除する一致判定)とは逆の、除外判定を担う。両者は責務を分けた別クラスとして存在し、一方に「一致/除外」の切り替えフラグを追加するような形にはしていない。

`[CreateAssetMenu]`を持ち、Unityエディタのメニューから直接アセットとして新規作成できる。

## フィールド/プロパティ
- `_excludedAttributes : List<AttributeType>` — ここに含まれる属性の攻撃では解除しない。

## 各メソッドの解説
### ShouldRelease(owner, attack) (override)
- `_excludedAttributes`が空リストの場合は`false`を返す(解除しない)。除外リストが空=「除外対象が無い」と解釈すると常に`true`を返してしまい、設定し忘れたアセットが最初の被弾で即座に解除される事故につながるため、[AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md)側の「未設定なら解除しない」ガードに合わせて明示的にガードしている(自動レビューの指摘で追加)。
- 空でなければ、`attack.Attribute`が`_excludedAttributes`に含まれていなければ`true`(解除する)、含まれていれば`false`を返す。

```csharp
public override bool ShouldRelease(CharacterStatus owner, HpStopperAttackInfo attack)
{
    if (_excludedAttributes.Count == 0) return false;
    return !_excludedAttributes.Contains(attack.Attribute);
}
```

- `owner`は現状使っていないが、基底クラスのシグネチャに従って受け取る。
- 攻撃タイプ(`AttackType`)による絞り込みは持たない。属性の除外のみに責務を絞っている。

## 用途
- HPストッパーを持たせたい敵の[EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`の各段の`ReleaseCondition`にこのアセットを割り当てる。「特定の属性以外を当てるまで倒せない敵」というギミックがこれだけで成立する。

## 協働クラス
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 基底クラス。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — 判定材料を運ぶ引数の型。
- [AttackAttributeReleaseCondition](AttackAttributeReleaseCondition.md) — 対をなす一致判定側の実装例。
- [CharacterStatus](CharacterStatus.md) — 判定対象。現状このクラスでは参照しない。
