---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Ability/AbilityExecutor.cs
---

# AbilityExecutor

## 概要
アビリティ・使用者・対象候補一覧を受け取り、対象解決→ヒットごとのダメージ算出→バフ・デバフ付与→`ApplyAdditionalEffect`呼び出し→[AbilityMotionState](AbilityMotionState.md).`RequestMotion`呼び出しまでを行う静的な実行エンジン(No.94で追加、`AbilityExecutor.cs:12-95`)。BattleLoop(別バッチ、ホワイトリスト対象なのでリンク: [BattleLoop](BattleLoop.md))がプレイヤー/エネミーの手番でアビリティを実行する際に呼び出す想定。

`static class`であり状態を持たない。全ての依存(各種Manager)は`Execute`の引数として都度渡される。

## Execute の処理順序
```csharp
public static void Execute(
    AbilityDataAsset ability,
    CharacterStatus user,
    IReadOnlyList<CharacterStatus> characters,
    StatusEffectManager statusEffectManager,
    SpecialParameterManager specialParameterManager,
    TurnOrderCalculator turnOrderCalculator,
    AbilityMotionState abilityMotionState,
    CharacterStatus selectedTarget = null)
```
(`AbilityExecutor.cs:14-22`)

1. [AbilityContext](AbilityContext.md)を`user`起点で1つ構築する。
2. `ResolveTargets`で`ability.Target`(`Single`/`All`/`SingleAlly`/`AllAlly`)に応じた対象リストを解決する。
3. `ability.CalculateAttackCount(context)`/`ability.CalculatePower(context)`でヒット数・1発威力を算出する。
4. `ability.TriggeredBuffs`を使用者(`user`)に`statusEffectManager.TryApply`で付与する(`null`の場合は空配列扱い — 新規作成直後のアセットで未設定になりうるためのガード、`AbilityExecutor.cs:29-35`のコメント)。
5. ヒットごとに、対象ごとのダメージを`CalculateDamagePerHit`で算出し[AbilityHit](AbilityMotionState.md)/`AbilityHitTargetDamage`として積み上げる。この時点ではまだHPには反映しない(下記「ダメージ反映の遅延」参照)。
6. 各対象に`ability.TriggeredDebuffs`を`statusEffectManager.TryApply`で付与し、続けて`ability.ApplyAdditionalEffect(...)`を呼ぶ。
7. 最後に`abilityMotionState.RequestMotion(...)`でモーション再生要求を送る。

## ダメージ計算式
```csharp
static float CalculateDamagePerHit(float power, CharacterStatus user, CharacterStatus target, AttackType attackType, AttributeType attribute)
{
    var rawDamage = power + (user.Attack - target.Defense);
    var attributeMultiplier = 1f - target.GetAttributeResistance(attribute);
    var attackTypeMultiplier = 1f - target.GetAttackTypeResistance(attackType);
    return Math.Max(0f, rawDamage * attributeMultiplier * attackTypeMultiplier);
}
```
(`AbilityExecutor.cs:68-74`)

1発あたりのダメージ = `max(0, (Power + 使用者Attack - 対象Defense) × (1 - 属性耐性) × (1 - 攻撃属性耐性))`。属性耐性・攻撃属性耐性はいずれも[CharacterStatus](CharacterStatus.md)側の`GetAttributeResistance`/`GetAttackTypeResistance`で個別に持つ。

威力計算(`powerPerHit`)は将来的に乱数などで毎ヒット変動しうるため、ヒットごとに`CalculateDamagePerHit`を都度呼び出し、その結果をHP反映(`NotifyHit`時)と表示(`DisplayDamage`)の両方で使い回すことで表示とHP反映のズレを防いでいる(`AbilityExecutor.cs:37-39`のコメント)。

## ダメージ反映の遅延(AbilityMotionState連携)
`AbilityExecutor`自体はダメージのHP反映を行わない。算出したヒット情報は`AbilityMotionRequest`として[AbilityMotionState](AbilityMotionState.md)へ渡し、実際のHP反映はView側がAnimationEventで`NotifyHit`を呼んだタイミングまで遅延される。これはダメージ表示とHPバーの減少を同じタイミングに揃えるための設計(ファイル冒頭コメント、`AbilityExecutor.cs:5-9`)。一方でバフ・デバフ付与と`ApplyAdditionalEffect`は従来通り`Execute`実行時点で即座に行われる。

## 対象解決(ResolveTargets)
- `AbilityTarget.All` — `characters`のうち`user`と`Team`が異なり、かつ`IsAlive`が`true`の全員。
- `AbilityTarget.AllAlly` — `characters`のうち`user`と`Team`が同じで、かつ`IsAlive`が`true`の全員。
- `AbilityTarget.SingleAlly` — `selectedTarget`があればそれ、無ければ生存している(`IsAlive`が`true`の)味方の先頭。
- それ以外(`Single`) — `selectedTarget`があればそれ、無ければ生存している敵side先頭(選択UI/AIが無い手番=現状は敵向けの暫定挙動として先頭を選ぶ)。

`selectedTarget`(呼び出し元が明示的に選んだ対象)自体は`IsAlive`を見ない。戦闘不能キャラを選ばせないようにする責務はカーソル/AI側にあり、`ResolveTargets`が担うのはあくまで「対象未指定時のフォールバック」および`All`/`AllAlly`の候補列挙から戦闘不能キャラを除く範囲。フォールバック候補が全員戦闘不能の場合、`FirstOrDefault`は`null`を返し対象は空リストになる([#143](https://app.notion.com/p/3d45414bc8b781b1b18fd52ae6854415)で追加)。この場合`Execute`はダメージ0件・デバフ付与なし・`ApplyAdditionalEffect`呼び出しなしのまま`RequestMotion`まで安全に完了する。実運用では、双方全滅すれば`BattleLoop.TryGetResult`の勝敗判定がこの状況に至る前に決着させる前提のため、空リストになる状況自体は稀(片方の陣営内で自分以外が全員戦闘不能、かつ相手陣営は残っている、といったケース限定)。

## 協働クラス
- [AbilityDataAsset](AbilityDataAsset.md) — 実行対象のマスターデータ。`CalculateAttackCount`/`CalculatePower`/`ApplyAdditionalEffect`を呼び出す。
- [AbilityContext](AbilityContext.md) — 都度構築して`AbilityDataAsset`側のvirtualメソッドに渡す。
- [StatusEffectManager](StatusEffectManager.md) — `TriggeredBuffs`/`TriggeredDebuffs`の付与に使う`TryApply`の呼び出し元。
- [SpecialParameterManager](SpecialParameterManager.md) — `AbilityContext`構築時に渡す。
- `TurnOrderCalculator`(ホワイトリスト対象、名称のみ言及) — `ApplyAdditionalEffect`に渡す。
- [AbilityMotionState](AbilityMotionState.md)(直接のホワイトリスト対象ではないが密結合のため触れる) — `RequestMotion`でモーション再生・実際のHP反映を委譲する先。
- [BattleLoop](BattleLoop.md) — `Execute`の呼び出し元。
