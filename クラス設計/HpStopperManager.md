---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopperManager.cs
---

# HpStopperManager

## 概要
戦闘中に存在する全ての[HpStopper](HpStopper.md)について、**解除条件をいつ評価し、いつ解除を確定させるか**を担うModel([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。解除は予約(被弾時)と確定(モーション完了後)の2段階に分かれており、このクラスが両方の入口になる。

評価を[CharacterStatus](CharacterStatus.md)自身に持たせなかったのは、解除条件が「受けた攻撃の属性」という、キャラクター自身の状態ではない外部情報を必要とするため。[CharacterStatus](CharacterStatus.md)は他システムへの依存を持たない純粋な状態保持クラスとして保たれており、そこにアビリティ実行の文脈を持ち込まずに済むよう、判定の駆動だけを別クラスへ切り出している。

## フィールド/プロパティ
- `_characters : IReadOnlyList<CharacterStatus>` — コンストラクタで[BattleMemberManager](BattleMemberManager.md).`Characters`から受け取る全キャラクター一覧。確定時に走査する対象。

## 各メソッドの解説
### コンストラクタ(battleMemberManager, abilityMotionState)
- `_characters`を保持したうえで、`abilityMotionState.OnMotionRequested`を購読して`OnMotionRequested`へつなぐ。
- 購読の破棄は行わない。戦闘シーンのLifetimeScopeと寿命が一致する常駐Modelであり、[StatusEffectManager](StatusEffectManager.md)が`TurnEnded`を購読しっぱなしにしているのと同じ扱い。

### OnMotionRequested(request) (private)
- `request`の`Attribute`/`AttackType`から[HpStopperAttackInfo](HpStopperAttackInfo.md)を組み立て、`request.Hits`の`TargetDamages`に含まれる対象(重複除去)それぞれについて`HpStopper?.MarkPendingReleaseIfSatisfied(target, attack)`を呼ぶ。
- 攻撃対象を`Hits`から取っているため、対象一覧を運ぶための専用フィールドを`AbilityMotionRequest`へ足す必要が無い。攻撃対象に含まれない敵のストッパーは評価されない。
- [AbilityMotionState](AbilityMotionState.md).`OnMotionRequested`はダメージがHPへ反映される前に発火するため、ここで予約を立てても契機になった攻撃のダメージはまだ`StopHp`で止まる。

### CommitPendingReleases()
- `_characters`を走査し、各キャラクターの`HpStopper.CommitPendingRelease()`を呼ぶ。`true`が返ったキャラクター(=この呼び出しで解除が確定したキャラクター)の`HpStopper.ReleaseMessage`を集め、`IReadOnlyList<string>`として返す(該当が無ければ空リスト)。
- **通知演出の要求(`HpStopperReleaseNoticeState.RequestNotice`の呼び出し)はこのクラスの責務に含まない。** 解除確定と通知表示の開始タイミングを分離し、表示を始める前に終了時合計ダメージポップアップの消滅を待てるようにするため([HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)参照)。メッセージをどう使うかは呼び出し元の[BattleLoop](BattleLoop.md)に委ねる。
- [BattleLoop](BattleLoop.md)がモーション完了(`OnMotionFinished`待ち)の後、`TurnManager.EndTurn`の直前に明示的に呼ぶ。
- **[AbilityMotionState](AbilityMotionState.md).`OnMotionFinished`を購読する形にしていない**のは、[BattleLoop](BattleLoop.md)自身も同じイベントを購読しており、両者が購読すると購読順に依存して「解除の確定が先か、ターン進行が先か」が変わってしまうため。[BattleLoop](BattleLoop.md)からの明示的な呼び出しにすることで、順序がコード上で読み取れるようにしている。
- ストッパーを持つ敵は通常1〜数体で走査コストは無視できる規模のため、対象キャラクターを事前に絞り込むキャッシュは設けていない。

## 用途
- [BattleLifetimeScope](BattleLifetimeScope.md)で`Lifetime.Singleton`として登録され、[BattleLoop](BattleLoop.md)へ依存注入される。[BattleLoop](BattleLoop.md)から参照されるため、`RegisterBuildCallback`による構築強制は不要(`BattlePauseCursorSystem`などとは異なり、遅延解決でも確実に構築される)。

## 協働クラス
- [HpStopper](HpStopper.md) — `MarkPendingReleaseIfSatisfied` / `CommitPendingRelease`を呼ぶ対象。
- [HpStopperAttackInfo](HpStopperAttackInfo.md) — このクラスが組み立てて引き渡す判定材料。
- [CharacterStatus](CharacterStatus.md) — `HpStopper`の保持元であり、走査対象。
- [BattleMemberManager](BattleMemberManager.md) — `Characters`の取得元。
- [AbilityMotionState](AbilityMotionState.md) — `OnMotionRequested`の購読先。
- [BattleLoop](BattleLoop.md) — `CommitPendingReleases`の呼び出し元。返り値のメッセージ一覧を受け取り、[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)への通知要求へつなぐ。
