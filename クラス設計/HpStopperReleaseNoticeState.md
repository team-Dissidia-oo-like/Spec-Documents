---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopperReleaseNoticeState.cs
---

# HpStopperReleaseNoticeState

## 概要
HPストッパーが解除された際にプレイヤーへ表示する通知メッセージについて、Model側の要求とView側の完了通知を仲介するクラス([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。[TotalDamagePopupState](TotalDamagePopupState.md)や`BattleIntroState`と同じ「Modelが演出を要求し、Viewが再生して完了を通知し返す」形を踏襲している。

[HpStopperManager](HpStopperManager.md)が解除確定時に`RequestNotice`を呼び、[FieldCharacter_ParentView](FieldCharacter_ParentView.md)が`OnNoticeRequested`を購読して通知オブジェクトを生成・一定時間表示し、破棄時に`NotifyNoticeFinished`を呼び返す。[BattleLoop](BattleLoop.md)は`IsPlaying`が`false`に戻るのを待ってからターンを終了させるため、演出中はターン進行が止まる。

同じアビリティで複数体のストッパーが同時に解除されうるため、メッセージはキューで保持して1件ずつ順番に表示する。全件の表示が終わるまで`IsPlaying`は`true`のままになる。

## フィールド/プロパティ
- `_pendingMessages : Queue<string>` — 表示待ちのメッセージ。
- `_onNoticeRequested : Subject<string>` / `OnNoticeRequested : Observable<string>` — 1件分の表示開始要求。View側が購読する。
- `_isPlaying : ReactiveProperty<bool>` / `IsPlaying : ReadOnlyReactiveProperty<bool>` — 通知を表示中(キューが残っている間を含む)かどうか。[BattleLoop](BattleLoop.md)がターン進行の停止判断に購読する。

## 各メソッドの解説
### RequestNotice(message)
- `message`をキューへ積む。表示中でなければそのまま次の1件の表示を開始する。
- [HpStopperManager](HpStopperManager.md).`CommitPendingReleases`が、解除が確定した敵ごとに呼ぶ。

### NotifyNoticeFinished()
- View側が1件分の表示を終えた(通知オブジェクトを破棄した)ときに呼ぶ。キューに次があればそれを表示し、無ければ`IsPlaying`を`false`にする。

### PlayNext() (private)
- キューが空なら`IsPlaying`を`false`にして戻る。残っていれば`IsPlaying`を`true`にし、1件取り出して`OnNoticeRequested`を発火する。

## 用途
- [BattleLifetimeScope](BattleLifetimeScope.md)で`Lifetime.Singleton`として登録され、[HpStopperManager](HpStopperManager.md)・[BattleLoop](BattleLoop.md)・[FieldCharacter_ParentView](FieldCharacter_ParentView.md)の3者へ注入される。

## 協働クラス
- [HpStopperManager](HpStopperManager.md) — `RequestNotice`の呼び出し元。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — `OnNoticeRequested`を購読して実際に表示し、`NotifyNoticeFinished`を呼び返すView。
- [BattleLoop](BattleLoop.md) — `IsPlaying`を購読し、演出が終わるまで`TurnManager.EndTurn`を遅らせる。
- [TotalDamagePopupState](TotalDamagePopupState.md) — 同じ「Model発の演出要求とView発の完了通知」パターンを採る既存クラス。
