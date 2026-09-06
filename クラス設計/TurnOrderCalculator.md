---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Turn/TurnOrderCalculator.cs
---

# TurnOrderCalculator

## 概要
- CTB(Charge Turn Battle)方式のゲージ進行アルゴリズムそのものを実装するクラス。[CharacterStatus](CharacterStatus.md).`NextTurnCount`(ゲージ値)を、`Speed`に応じて連続時間モデルで進め、閾値`ActionThreshold`(=100)に最初に到達したキャラクターを行動者として確定する(`TurnOrderCalculator.cs:5-6`)。
- 「ゲージを書き換えずに予測するだけ」の`Simulate`(UI表示用のルックアヘッド)と、「実際にゲージを進めて確定する」`Advance`の2系統を分離しているのが設計上の要点。両者は内部で同じ`AdvanceToNextActor`アルゴリズムを共有する。
- ステート(キャラクターのゲージ配列)を自身では持たず、常に呼び出し側から渡された`IReadOnlyList<CharacterStatus>`に対して処理する。[TurnManager](TurnManager.md)からSingletonとして注入される他、[BattleLoop](BattleLoop.md)からも[AbilityExecutor](AbilityExecutor.md)経由の`Delay`効果実行のために参照される。

## ゲージ進行アルゴリズム: AdvanceToNextActor (`TurnOrderCalculator.cs:86-109`)
- 各キャラクターについて、閾値到達までに必要な「ティック数」を`TicksToThreshold(speed, gauge) = (100 - gauge) / speed`(ゲージが既に100以上なら0)で算出し、その最小値を持つキャラクターを行動者として選ぶ。
- 同着(ティック数が完全に等しい)の場合は`Speed`が高い方を優先する(`TurnOrderCalculator.cs:95`の`isTieButHigherSpeed`)。
- 行動者が決まったら、**全キャラクター**のゲージを`gauges[i] += characters[i].Speed * minTicks`で一律に進める(`TurnOrderCalculator.cs:103-107`)。行動者だけでなく全員のゲージがこのティック数分だけ進む点が、単純な「一番速いキャラのゲージを100にする」実装との違い。
- [`CharacterStatus`](CharacterStatus.md).`IsAlive == false`(戦闘不能)のキャラクターは行動者選出の候補から除外する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。ゲージ自体は生死に関わらず全キャラクター分を進める(除外するのは「行動者として選ばれるかどうか」のみ)。`Simulate`/`Advance`のどちらもこのメソッドを経由するため、ルックアヘッド表示・実際の行動順選出の両方に一律で反映される。呼び出し元([BattleLoop](BattleLoop.md).`TryGetResult`)が両陣営とも全滅していないことをターン進行前に必ず確認しているため、このメソッドが「候補となる生存キャラが1体もいない」状態で呼ばれることは無い(呼び出し元が保証する前提条件)。

```csharp
static float TicksToThreshold(float speed, float gauge)
{
    float remaining = ActionThreshold - gauge;
    return remaining <= 0f ? 0f : remaining / speed;
}
```
(`TurnOrderCalculator.cs:111-115`)

## Simulate(characters, turnCount) — 非破壊のルックアヘッド (`TurnOrderCalculator.cs:9-21`)
- `CaptureGauges`で現在の`NextTurnCount`をローカル配列にコピーし、`characters`自体(`NextTurnCount`)は一切書き換えない。
- `turnCount`回`AdvanceToNextActor`を繰り返し、毎回`gauges[actorIndex] -= ActionThreshold`だけローカル配列上で減算して次のシミュレーションに備える。結果は`TurnNode`のリストとして返る。[TurnManager](TurnManager.md).`RefreshUpcomingTurns`がこれを呼び、`UpcomingTurns`(ターン順ストリップ表示用)を更新する。

## Advance(characters) — 実際の1手進行 (`TurnOrderCalculator.cs:24-36`)
- `Simulate`と同じ`AdvanceToNextActor`で行動者を決めた後、今度は`characters[i].NextTurnCount = gauges[i]`で**実際に**全キャラクターのゲージを書き戻す。さらに行動者のゲージから`ActionThreshold`を減算する。
- **確認済みの現在の挙動(旧設計ドキュメントからの修正点)**: 行動者のゲージ計算は`AdvanceToNextActor`内で`gauges[actorIndex] = gauge + Speed * TicksToThreshold(Speed, gauge)`となり、`TicksToThreshold`が`(100 - gauge) / Speed`を返す限り、この式は`Speed`に依存せず厳密に`100`になる(浮動小数誤差を除く)。そのため`Advance`が行動者のゲージから`ActionThreshold(=100)`を引いた後の残余ゲージは、**Speedに関わらず常に厳密に0**になる。
  - 旧設計ドキュメントには「行動キャラは端数(remainder)のゲージを持ち越す」という記述があったが、これはticket No.91(Dissidia-oo-like PR #133で修正済み)以前の古い記述であり、現在のコードでは該当しない。連続時間モデルで閾値にちょうど到達する形になっているため、単一キャラクターのケースに限らず、行動直後の残余ゲージは常に0である。

## Delay(target, characters) — ターン遅延効果 (`TurnOrderCalculator.cs:39-74`, ticket No.87で追加)
- 対象キャラクター(`target`)の次の行動予定を、現在の行動順予測上で「直後に控える別キャラクターの直後」までずらす。バフ・デバフ系のアビリティ効果([BuffDispelAndDelayAbilityDataAsset](BuffDispelAndDelayAbilityDataAsset.md)など)から呼ばれる想定。
- 手順:
  1. `characters.Count * 4 + 4`ターン分を`Simulate`でルックアヘッドし、その中から`target`が最初に登場するインデックス(`targetIndex`)を探す。見つからなければ何もしない。
  2. `targetIndex`より後で、`target`以外の最初のアクター(`nextActor`)を探す。見つからなければ(ルックアヘッド窓内に他キャラの手番が無ければ)何もしない。
  3. `nextActor`が閾値に到達するまでのティック数(`ticksForNext`)を算出し、`target.NextTurnCount = ActionThreshold - target.Speed * (ticksForNext + DelayEpsilon)`で`target`のゲージをリセットする。`DelayEpsilon = 0.001f`(`TurnOrderCalculator.cs:6`)だけ余分に引くことで、次回の`AdvanceToNextActor`で`nextActor`と同着にならず必ず`nextActor`の**直後**になるようにしている。
- ルックアヘッド窓(`characters.Count * 4 + 4`ターン)内に条件を満たすフォロワーが見つからない場合は、`target`のゲージを変更せず何もしない(サイレントに無効化される)。

## 協働クラス
- [CharacterStatus](CharacterStatus.md): ゲージ(`NextTurnCount`)・`Speed`の読み書き対象。`IsAlive`を行動者選出時の絞り込みに参照する。
- [TurnNode](TurnNode.md): `Simulate`/`Advance`の戻り値の型。
- [TurnManager](TurnManager.md): `Simulate`/`Advance`の主な呼び出し元。
- [AbilityExecutor](AbilityExecutor.md) / [BuffDispelAndDelayAbilityDataAsset](BuffDispelAndDelayAbilityDataAsset.md): `Delay`の呼び出し元(ターン遅延系アビリティ効果)。
