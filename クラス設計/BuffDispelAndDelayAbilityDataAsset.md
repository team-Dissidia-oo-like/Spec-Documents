---
tags: [Battle, MasterSO, 派生クラス]
defined_file: Assets/Project/Scripts/MasterSO/Ability/BuffDispelAndDelayAbilityDataAsset.cs
---

# BuffDispelAndDelayAbilityDataAsset

## 概要
[AbilityDataAsset](AbilityDataAsset.md)の具象サブクラスの1つ。対象のバフを1つ消し、同時に対象の行動順を1つ遅延させるアビリティ(例: 2-ホワイトレーザー、No.87で追加)。`[CreateAssetMenu(fileName = "BuffDispelAndDelayAbilityData", menuName = "Scriptable Objects/Ability/BuffDispelAndDelayAbilityDataAsset")]`(`BuffDispelAndDelayAbilityDataAsset.cs:6-7`)。

固有フィールドは持たず、`ApplyAdditionalEffect`のオーバーライドのみで挙動を表現している。

## メソッド
```csharp
public override void ApplyAdditionalEffect(
    string userId,
    string targetId,
    StatusEffectManager statusEffectManager,
    TurnOrderCalculator turnOrderCalculator,
    IReadOnlyList<CharacterStatus> characters)
{
    statusEffectManager.TryRemoveOneBuff(targetId);

    var target = characters.FirstOrDefault(c => c.Id == targetId);
    if (target != null)
    {
        turnOrderCalculator.Delay(target, characters);
    }
}
```
(`BuffDispelAndDelayAbilityDataAsset.cs:9-23`)

- [StatusEffectManager](StatusEffectManager.md).`TryRemoveOneBuff(targetId)`で対象が持つバフを任意に1つ取り除く(バフを持たない場合は何も起きない)。
- `characters`から`targetId`に対応する[CharacterStatus](CharacterStatus.md)を解決し、`TurnOrderCalculator.Delay(target, characters)`(ホワイトリスト対象、名称のみ言及)を呼んで対象の次回行動順を後ろへずらす。
- バフ剥がしと行動順遅延は独立して実行される(バフが無くても遅延は実行される、`target`が解決できなければ遅延処理自体をスキップ)。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 基底クラス。`ApplyAdditionalEffect`をオーバーライド。
- [StatusEffectManager](StatusEffectManager.md) — `TryRemoveOneBuff`の呼び出し先。
- `TurnOrderCalculator`(ホワイトリスト対象、名称のみ言及) — `Delay`の呼び出し先。
- [AbilityExecutor](AbilityExecutor.md) — `ApplyAdditionalEffect`の呼び出し元。
