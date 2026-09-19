---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopper.cs
---

# HpStopper

## 概要
敵ギミック「HPストッパー」の1段ぶんのランタイム状態を保持するプレーンC#クラス。[CharacterStatus](CharacterStatus.md)が`HpStopper`プロパティとして「現在アクティブな1段」を1つだけ保持する([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。1体の敵は複数段のHPストッパーを持てる(段階式)が、その場合も[CharacterStatus](CharacterStatus.md)が同時に参照する`HpStopper`インスタンスは常に1つで、残りの段は[CharacterStatus](CharacterStatus.md).`HpStopperQueue`に控えている。

[BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[HpStopperSetting](HpStopperSetting.md)から生成し、以降は戦闘中ずっと同じインスタンスが使われる。ストッパーを持たないキャラクターでは[CharacterStatus](CharacterStatus.md).`HpStopper`がnullのままになるため、このクラスが存在すること自体が「(その段の)ストッパーを持つ」ことを表す。

このクラスは2つの独立した状態遷移を持つ。

- **発動**(`HasActivated`、1段目のみ・2段目以降はそれぞれの段がアクティブになった後で判定される): HPが初めてこの段の`StopHp`に達した瞬間。一度trueになったら戻らない。
- **解除**: `HasPendingRelease`(予約)→`IsReleased`(確定)の2段階。**解除の契機になった攻撃のダメージ自体はストッパーに止められ、通るのは次の攻撃から**という仕様のため、条件を満たした瞬間に`IsReleased`を立ててしまうと同じアビリティのダメージが下限を割り込んでしまう。予約と確定を分け、確定を[BattleLoop](BattleLoop.md)がモーション完了後に行うことでこれを防いでいる。

発動と解除はどちらも「解除メッセージと同じ通知の仕組み」でプレイヤーへ伝える。発動していないうちは解除条件の評価自体が始まらない([HpStopperManager](HpStopperManager.md).`OnMotionRequested`参照)ため、発動通知が無いと「突然ダメージが反映されなくなった」ようにしか見えない、という検証時の指摘を受けて追加された。

## フィールド/プロパティ
- `StopHp : int` — コンストラクタでのみ設定される、この段が発動中のHP下限値。
- `ActivationMessage : string` — HPが初めてこの段の`StopHp`に達した(=発動した)瞬間にプレイヤーへ表示するメッセージ。[HpStopperManager](HpStopperManager.md)が[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)へ渡す。
- `ReleaseMessage : string` — 解除時にプレイヤーへ表示するメッセージ。[HpStopperManager](HpStopperManager.md)が[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)へ渡す。
- `_releaseCondition : HpStopperReleaseCondition` — コンストラクタで受け取る解除条件アセット。
- `HasActivated : bool`(privateセッター) — HPが一度でもこの段の`StopHp`に達したかどうか。一度`true`になったら戻らない。
- `HasPendingActivationNotice : bool`(privateセッター) — 発動はしたが、まだ発動通知を行っていない状態。`TryActivate`で立ち、`ConsumePendingActivationNotice`で降りる。
- `IsReleased : bool`(privateセッター) — 解除が確定しているかどうか。`CommitPendingRelease`でのみ`true`になり、一度`true`になったら二度と`false`に戻らない(解除されたストッパーの再発動は行わない仕様)。
- `HasPendingRelease : bool`(privateセッター) — 解除条件を満たしたが、まだ確定していない状態。`MarkPendingReleaseIfSatisfied`で立ち、`CommitPendingRelease`で降りる。

## 各メソッドの解説
### TryActivate()
- HPがこの段の`StopHp`に達した(=発動した)瞬間に一度だけ`true`を返す。既に`HasActivated`なら何もせず`false`を返す(冪等)。
- [CharacterStatus](CharacterStatus.md).`ApplyDamage`が、HP反映後の値が`StopHp`以下になったタイミングで毎回呼ぶ。呼ぶ側では「初めて達したかどうか」を意識せず、`ApplyDamage`のたびに無条件で呼んでよい設計になっている。

### ConsumePendingActivationNotice()
- `HasPendingActivationNotice`が立っていれば`false`に戻して`true`を返す。既に消費済み、またはそもそも未発動なら何もせず`false`を返す。
- [HpStopperManager](HpStopperManager.md).`CollectActivationMessages`がターン終了時に呼び、発動通知が1回だけ行われるようにする。

### MarkPendingReleaseIfSatisfied(owner, attack)
- 既に`IsReleased`または`HasPendingRelease`なら何もしない。それ以外の場合に`_releaseCondition.ShouldRelease(owner, attack)`を評価し、`true`なら`HasPendingRelease`を立てる。
- この時点では`IsReleased`を変えないため、`GetHpFloor()`の戻り値も変わらない。つまり、解除の契機になったアビリティのダメージは従来どおり`StopHp`で止まる。
- [HpStopperManager](HpStopperManager.md)が[AbilityMotionState](AbilityMotionState.md).`OnMotionRequested`を購読して呼ぶ。1回のアビリティで複数ヒットがあっても、購読するのはモーション要求の1回だけなので評価も1回で済む。
- 引数
  - `owner : CharacterStatus`: このストッパーを持っているキャラクター。解除条件へそのまま引き渡す。
  - `attack : HpStopperAttackInfo`: 受けた攻撃の属性・攻撃タイプ。解除条件へそのまま引き渡す。

### CommitPendingRelease()
- `HasPendingRelease`が立っていれば`IsReleased`を`true`に、`HasPendingRelease`を`false`にして`true`を返す。予約が無ければ何もせず`false`を返す。
- 戻り値は「この呼び出しで解除が確定したか」を表す。[HpStopperManager](HpStopperManager.md)はこれを見て、解除された段の`ReleaseMessage`だけを集めて呼び出し元へ返す。
- [BattleLoop](BattleLoop.md)がモーション完了後に[HpStopperManager](HpStopperManager.md).`CommitPendingReleases`経由で呼ぶ。

### GetHpFloor()
- `IsReleased`が`false`なら`StopHp`、`true`なら`0`を返す。[CharacterStatus](CharacterStatus.md).`ApplyDamage`がHPのクランプ下限として使う。
- `HasPendingRelease`は見ない。予約中はまだストッパーが効いている状態であり、ここで`0`を返してしまうと「契機になった攻撃は止める」という仕様が崩れる。
- 解除済みの場合に`0`を返すことで、[CharacterStatus](CharacterStatus.md)側は「ストッパーが無い/解除済み/発動中」を区別せず一律に下限値としてだけ扱えばよくなり、`ApplyDamage`の分岐が増えない。

## 用途
- [CharacterStatus](CharacterStatus.md).`ApplyDamage`が`GetHpFloor()`を呼び、HP反映時のクランプ下限に使う。ダメージ反映後、`TryActivate()`も同じ`ApplyDamage`から呼ばれる。
- [HpStopperManager](HpStopperManager.md)が、アビリティのモーション要求時に`MarkPendingReleaseIfSatisfied`を、モーション完了後に`ConsumePendingActivationNotice`と`CommitPendingRelease`を呼ぶ。

## 協働クラス
- [CharacterStatus](CharacterStatus.md) — このクラスを`HpStopper`として保持し、`GetHpFloor()`をHPクランプに、`TryActivate()`を発動検知に使う側。
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 保持している解除条件アセット。`MarkPendingReleaseIfSatisfied`から`ShouldRelease`を呼ぶ。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — 解除条件へ引き渡す判定材料。
- [HpStopperManager](HpStopperManager.md) — 発動通知・予約・確定いずれの呼び出し元。
- [BattleMemberManager](BattleMemberManager.md) — [HpStopperSetting](HpStopperSetting.md)からこのインスタンスを生成する側。段階式の場合、先頭の段だけがこのクラスのインスタンスとして[CharacterStatus](CharacterStatus.md).`HpStopper`へ渡され、残りは[CharacterStatus](CharacterStatus.md).`HpStopperQueue`へ積まれる。
