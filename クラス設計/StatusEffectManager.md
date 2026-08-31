---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/StatusEffect/StatusEffectManager.cs
---

# StatusEffectManager

## 概要
戦闘中の全キャラクターについて、現在付与されているバフ・デバフ([ActiveStatusEffect](ActiveStatusEffect.md)のリスト)を`characterId`ごとに保持・管理するクラス(`StatusEffectManager.cs:11-192`)。1キャラあたり最大`MaxSlotCount = 10`枠(バフ・デバフ共通プール)という制約のもとで、新規付与時の枠の空き状況に応じてどれを上書きするかを決める優先度アルゴリズム(`TryApply`)が本クラスの中核。

このバッチの中で最も重要なクラスであり、[AbilityExecutor](AbilityExecutor.md)から`TryApply`が呼ばれることでバフ・デバフの実際の付与が発生し、[AbilityContext](AbilityContext.md)から`GetBuffState`が呼ばれることでアビリティ効果量計算がバフ・デバフ状態を参照する、両方の起点になっている。

## フィールド/プロパティ
- `MaxSlotCount = 10 : const int` — 1キャラが同時に持てるバフ・デバフの枠数(バフ・デバフ合算、`Frame`の種類も問わない共通プール)。
- `_activeEffectsByCharacterId : Dictionary<string, List<ActiveStatusEffect>>` — `characterId`をキーにした[ActiveStatusEffect](ActiveStatusEffect.md)リストの辞書。実体のストレージ。
- `_characters : IReadOnlyList<CharacterStatus>` — コンストラクタで`battleMemberManager.Characters`から受け取る全キャラクター参照。`characterId`から[CharacterStatus](CharacterStatus.md)を逆引きするために使う。
- `_appliedOrderCounter : int` — `TryApply`のたびにインクリメントされる通し番号。新規[ActiveStatusEffect](ActiveStatusEffect.md)の`AppliedOrder`として渡され、上書きアルゴリズムの並べ替えキーになる。

## コンストラクタと依存
```csharp
public StatusEffectManager(TurnManager turnManager, BattleMemberManager battleMemberManager)
{
    turnManager.TurnEnded += HandleTurnEnded;
    _characters = battleMemberManager.Characters;
}
```
(`StatusEffectManager.cs:15-19`)

- [TurnManager](TurnManager.md).`TurnEnded`イベントを購読し、対象キャラ自身の手番が終わるタイミングで持続ターンを消化する。あくまで`StatusEffectManager`側が一方的に[TurnManager](TurnManager.md)を購読するだけの一方向の依存であり、[TurnManager](TurnManager.md)は`StatusEffectManager`の存在を知らない(疎結合)。
- [BattleMemberManager](BattleMemberManager.md)への依存はNo.94で追加されたもので、`characterId → CharacterStatus`の解決に使う。`OnApplied`/`OnRemoved`フック呼び出し時にターゲットの実体([CharacterStatus](CharacterStatus.md))を渡す必要が出てきたために追加された。

## ターン経過による自動消化
```csharp
void HandleTurnEnded(CharacterStatus actor)
{
    if (!_activeEffectsByCharacterId.TryGetValue(actor.Id, out var list)) return;
    foreach (var effect in list.ToList())
    {
        effect.RemainingTurns--;
        if (effect.RemainingTurns <= 0)
        {
            list.Remove(effect);
            effect.Asset.OnRemoved(actor, this);
        }
    }
}
```
(`StatusEffectManager.cs:26-42`)

- 減算されるのは「`actor`(=手番が終わったキャラ)自身が持つ効果」のみ。他キャラの効果はそのキャラ自身の手番終了時にしか減らない(ターン制で自分の番が回ってくるたびに1消化される設計)。
- `list.ToList()`で複製してからforeachしているのは、ループ中に`list.Remove`で元のリストを変更するため。

## 上書き優先度アルゴリズム(TryApply)
ファイル冒頭のコメント(`StatusEffectManager.cs:5-10`)に要約されている通り、1キャラ10枠・無/銀/金共通プールという制約下で、次の優先順位に従う。

1. **同名効果が既にある → 常にそれを上書き**(枠が空いているかどうかは無関係)。持続ターンがリセットされる。
2. **空き枠がある → そのまま追加**。
3. **満杯かつ無枠(`EffectFrame.None`)の既存効果がある → その中で最も直近に付与されたもの(`AppliedOrder`最大)を上書き**。
4. **満杯・無枠なし・新規効果が金枠(`Gold`)でない(=無枠または銀枠) → 付与失敗**。
5. **満杯・無枠なし・新規効果が金枠 → 直近付与されたものから遡って金枠以外(=銀枠)を探し上書き。全部金枠なら失敗**。

実装は次の通り(`StatusEffectManager.cs:44-99`):

```csharp
public bool TryApply(string characterId, StatusEffectDataAsset effect)
{
    var target = ResolveCharacter(characterId);
    var list = GetOrCreateList(characterId);

    var sameName = list.FirstOrDefault(e => e.Name == effect.Name);
    if (sameName != null) { /* 1: 同名を常に上書き */ }

    if (list.Count < MaxSlotCount) { /* 2: 空き枠に追加 */ }

    var mostRecentNoneFrame = list
        .Where(e => e.Frame == EffectFrame.None)
        .OrderByDescending(e => e.AppliedOrder)
        .FirstOrDefault();
    if (mostRecentNoneFrame != null) { /* 3: 直近の無枠を上書き */ }

    if (effect.Frame != EffectFrame.Gold) { return false; } /* 4 */

    // 無枠が存在しない(=残りは銀・金枠のみ)ので、付与順が新しい順に走査し、
    // 最初に見つかった金枠以外(=銀枠)を上書き対象にする。直近が金枠なら1つ前を見る、を繰り返す形になる。
    // 該当が無ければ(=全て金枠)null のままとなり、下のnullチェックで付与失敗になる。
    var evictTarget = list
        .OrderByDescending(e => e.AppliedOrder)
        .FirstOrDefault(e => e.Frame != EffectFrame.Gold);
    if (evictTarget == null) { return false; }
    list.Remove(evictTarget);
    evictTarget.Asset.OnRemoved(target, this);
    list.Add(CreateActive(effect));
    effect.OnApplied(target, this);
    return true;
}
```
(抜粋。全文は`StatusEffectManager.cs:66-99`)

各分岐で上書き/追加が成立した場合、除去される効果には`OnRemoved(target, this)`、新規効果には`OnApplied(target, this)`がその場で呼ばれる(No.94で追加、[StatusEffectDataAsset](StatusEffectDataAsset.md)参照)。`target`は`ResolveCharacter`が解決できなければ`null`になりうる。

## その他の操作メソッド(No.94で追加)
- `Remove(characterId, effect)` — [ActiveStatusEffect](ActiveStatusEffect.md)インスタンスを直接指定して取り除く。
- `TryRemoveEffect(characterId, effect)` — `StatusEffectDataAsset`(マスターデータ)を指定して、それに対応する`ActiveStatusEffect`を取り除く。`MutuallyExclusiveBuffDataAsset`/`MutuallyExclusiveDebuffDataAsset`の`OnApplied`が競合効果を消すのに使う。
- `TryRemoveOneBuff(characterId)` — 対象が持つバフを任意に1つ(先頭に見つかったもの)取り除く。例: `BuffDispelAndDelayAbilityDataAsset`(2-ホワイトレーザー)。
- `TryTransferOneBuff(fromId, toId)` — `fromId`のバフを1つ奪って`toId`へ`TryApply`で付与する(例: 1-スティールショット)。奪う側の枠状況にかかわらず元のキャラからは取り除かれ、付与に失敗しても戻らない仕様。
- `TransferAllBuffs`/`TransferAllDebuffs(fromId, toId)` — 共通の`TransferAll`ヘルパーで、`fromId`が持つバフ/デバフを全て`toId`へ`TryApply`で移す(例: EX-ミラージュスワップ)。移せた数を返す。

## 参照系メソッド
- `GetActiveEffects(characterId) : IReadOnlyList<ActiveStatusEffect>` — 現在の付与状態をそのまま公開する。
- `GetBuffState(characterId) : ICharacterBuffState` — 現在のリストをラップした[CharacterBuffState](CharacterBuffState.md)を都度new生成して返す(`StatusEffectManager.cs:177`)。[AbilityContext](AbilityContext.md)が`Self`/`Allies`/`Enemies`の構築に利用する。

## 協働クラス
- [TurnManager](TurnManager.md) — `TurnEnded`購読元(一方向依存)。
- [BattleMemberManager](BattleMemberManager.md) — `characterId → CharacterStatus`解決に使う`Characters`の提供元。
- [ActiveStatusEffect](ActiveStatusEffect.md) / [StatusEffectDataAsset](StatusEffectDataAsset.md) — 保持・操作対象。
- [CharacterBuffState](CharacterBuffState.md) — `GetBuffState`の返り値の実体。
- [AbilityExecutor](AbilityExecutor.md) — `TryApply`の主な呼び出し元(アビリティのTriggeredBuffs/TriggeredDebuffs付与)。
- [AbilityContext](AbilityContext.md) — `GetBuffState`の主な呼び出し元。
