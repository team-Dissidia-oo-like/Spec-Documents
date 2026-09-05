---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Pause/BattlePauseState.cs
---

# BattlePauseState

## 概要
戦闘の一時停止状態を保持し、一時停止/再開に伴う副作用(`Time.timeScale`の切り替え、[BattleInput](BattleInput.md)の入力ActionMap切り替え)を一手に引き受けるクラス。[BattleIntroState](BattleIntroState.md)と同じ「単純なReactivePropertyのラッパー」の型を踏襲するが、値の変化そのものに副作用を持つ点が異なる。

`Pause`/`Resume`はどちらも冪等(既に同じ状態なら何もしない)。これにより、[BattlePauseCursorSystem](BattlePauseCursorSystem.md)側で「現在ポーズ中かどうか」を毎回意識せずに呼び出せる。

一時停止中は`Time.timeScale = 0`にするだけで、DOTween(デフォルト設定はtimeScaleに追従)・Animator・`UniTask.Delay`(デフォルトのDeltaTime方式はtimeScaleに追従)がすべて連動して停止するため、[BattleLoop](BattleLoop.md)や[TurnOrderCalculator](TurnOrderCalculator.md)などの戦闘進行ロジック自体には一切変更を加えない([ポーズ画面](../機能/ポーズ画面.md)「概要」参照)。

## フィールド/プロパティ
- `_battleInput : BattleInput` — コンストラクタで受け取る協働クラス。`Pause`/`Resume`から`SetPaused`を呼ぶために保持する。
- `_isPaused : ReactiveProperty<bool>`(公開名`IsPaused`) — 一時停止中かどうか。初期値`false`。

## 各メソッドの解説

### コンストラクタ
- `battleInput`をフィールドに保持するだけの単純なコンストラクタ。
- VContainerによるDI解決時に、`BattlePauseState`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleInput: [BattleInput](BattleInput.md)(`SetPaused`で入力ActionMapを切り替える呼び出し先)がDIされる。

### Pause
- `_isPaused.Value`が既に`true`の場合は何もしない。それ以外は`_isPaused.Value = true`、`Time.timeScale = 0f`、`_battleInput.SetPaused(true)`の順に実行する。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)が、Escキー押下時([BattleMenuManager](BattleMenuManager.md).`IsSelectingAlly`が`false`の場合のみ)に呼ぶ。
- 引数
  - なし

### Resume
- `_isPaused.Value`が既に`false`の場合は何もしない。それ以外は`_isPaused.Value = false`、`Time.timeScale = 1f`、`_battleInput.SetPaused(false)`の順に実行する。
- [BattlePauseMenuManager](BattlePauseMenuManager.md).`Confirm`(「戻る」選択時)、および[BattlePauseCursorSystem](BattlePauseCursorSystem.md)(ポーズ中のCancel入力時)から呼ばれる。
- 引数
  - なし

## 用途
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)がEscキー入力(ポーズ開始)・ポーズ中のCancel入力(再開)の起点として呼ぶ。
- [BattlePauseMenuManager](BattlePauseMenuManager.md)が「戻る」確定時の再開処理として呼ぶ。
- [BattlePause_ViewModel](BattlePause_ViewModel.md)経由で[BattlePause_ParentView](BattlePause_ParentView.md)が`IsPaused`を購読し、暗転・ポーズメニュー・クエスト情報の表示/非表示を切り替える。

## 協働クラス
- [BattleInput](BattleInput.md) — `SetPaused`の呼び出し先。一時停止中は`Battle`ActionMapを無効化し`Pause`ActionMapを有効化する。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md) — `Pause`/`Resume`の主な呼び出し元。
- [BattlePauseMenuManager](BattlePauseMenuManager.md) — 「戻る」確定時に`Resume`を呼ぶ。
- [BattlePause_ViewModel](BattlePause_ViewModel.md) — `IsPaused`の中継元。
