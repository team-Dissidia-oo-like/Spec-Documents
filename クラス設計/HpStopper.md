---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopper.cs
---

# HpStopper

## 概要
敵ギミック「HPストッパー」のランタイム状態を保持するプレーンC#クラス。停止HP値・解除条件アセット・解除時のメッセージ・解除状態の4点を持つ小さなクラスで、[CharacterStatus](CharacterStatus.md)が`HpStopper`プロパティとして1体につき1つ保持する([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

[BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[HpStopperSetting](HpStopperSetting.md)から生成し、以降は戦闘中ずっと同じインスタンスが使われる。ストッパーを持たないキャラクターでは[CharacterStatus](CharacterStatus.md).`HpStopper`がnullのままになるため、このクラスが存在すること自体が「ストッパーを持つ」ことを表す。

解除状態を`HasPendingRelease`(予約)と`IsReleased`(確定)の2段階で持つのがこのクラスの要点。**解除の契機になった攻撃のダメージ自体はストッパーに止められ、通るのは次の攻撃から**という仕様のため、条件を満たした瞬間に`IsReleased`を立ててしまうと同じアビリティのダメージが下限を割り込んでしまう。予約と確定を分け、確定を[BattleLoop](BattleLoop.md)がモーション完了後に行うことでこれを防いでいる。

## フィールド/プロパティ
- `StopHp : int` — コンストラクタでのみ設定される、ストッパー発動中のHP下限値。
- `ReleaseMessage : string` — 解除時にプレイヤーへ表示するメッセージ。[HpStopperManager](HpStopperManager.md)が[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)へ渡す。
- `_releaseCondition : HpStopperReleaseCondition` — コンストラクタで受け取る解除条件アセット。
- `IsReleased : bool`(privateセッター) — 解除が確定しているかどうか。`CommitPendingRelease`でのみ`true`になり、一度`true`になったら二度と`false`に戻らない(解除されたストッパーの再発動は行わない仕様)。
- `HasPendingRelease : bool`(privateセッター) — 解除条件を満たしたが、まだ確定していない状態。`MarkPendingReleaseIfSatisfied`で立ち、`CommitPendingRelease`で降りる。

## 各メソッドの解説
### MarkPendingReleaseIfSatisfied(owner, attack)
- 既に`IsReleased`または`HasPendingRelease`なら何もしない。それ以外の場合に`_releaseCondition.ShouldRelease(owner, attack)`を評価し、`true`なら`HasPendingRelease`を立てる。
- この時点では`IsReleased`を変えないため、`GetHpFloor()`の戻り値も変わらない。つまり、解除の契機になったアビリティのダメージは従来どおり`StopHp`で止まる。
- [HpStopperManager](HpStopperManager.md)が[AbilityMotionState](AbilityMotionState.md).`OnMotionRequested`を購読して呼ぶ。1回のアビリティで複数ヒットがあっても、購読するのはモーション要求の1回だけなので評価も1回で済む。
- 引数
  - `owner : CharacterStatus`: このストッパーを持っているキャラクター。解除条件へそのまま引き渡す。
  - `attack : HpStopperAttackInfo`: 受けた攻撃の属性・攻撃タイプ。解除条件へそのまま引き渡す。

### CommitPendingRelease()
- `HasPendingRelease`が立っていれば`IsReleased`を`true`に、`HasPendingRelease`を`false`にして`true`を返す。予約が無ければ何もせず`false`を返す。
- 戻り値は「この呼び出しで解除が確定したか」を表す。[HpStopperManager](HpStopperManager.md)はこれを見て、解除された敵の`ReleaseMessage`だけを集めて呼び出し元へ返す。
- [BattleLoop](BattleLoop.md)がモーション完了後に[HpStopperManager](HpStopperManager.md).`CommitPendingReleases`経由で呼ぶ。

### GetHpFloor()
- `IsReleased`が`false`なら`StopHp`、`true`なら`0`を返す。[CharacterStatus](CharacterStatus.md).`ApplyDamage`がHPのクランプ下限として使う。
- `HasPendingRelease`は見ない。予約中はまだストッパーが効いている状態であり、ここで`0`を返してしまうと「契機になった攻撃は止める」という仕様が崩れる。
- 解除済みの場合に`0`を返すことで、[CharacterStatus](CharacterStatus.md)側は「ストッパーが無い/解除済み/発動中」を区別せず一律に下限値としてだけ扱えばよくなり、`ApplyDamage`の分岐が増えない。

## 用途
- [CharacterStatus](CharacterStatus.md).`ApplyDamage`が`GetHpFloor()`を呼び、HP反映時のクランプ下限に使う。
- [HpStopperManager](HpStopperManager.md)が、アビリティのモーション要求時に`MarkPendingReleaseIfSatisfied`を、モーション完了後に`CommitPendingRelease`を呼ぶ。

## 協働クラス
- [CharacterStatus](CharacterStatus.md) — このクラスを保持し、`GetHpFloor()`をHPクランプに使う側。
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 保持している解除条件アセット。`MarkPendingReleaseIfSatisfied`から`ShouldRelease`を呼ぶ。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — 解除条件へ引き渡す判定材料。
- [HpStopperManager](HpStopperManager.md) — 予約・確定の呼び出し元。
- [BattleMemberManager](BattleMemberManager.md) — [HpStopperSetting](HpStopperSetting.md)からこのインスタンスを生成する側。
