---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Pause/BattlePauseCursorSystem.cs
---

# BattlePauseCursorSystem

## 概要
[BattleInput](BattleInput.md)の入力イベント(`OnCancelEvent`/`OnPauseMoveEvent`/`OnPauseConfirmEvent`/`OnPauseCancelEvent`)を購読し、ポーズの開始/再開/メニュー操作へ変換するクラス。既存の[BattleCursorSystem](BattleCursorSystem.md)(入力とメニュー状態を仲介する役割)と対になる位置付けだが、扱う対象がポーズ関連の入力のみである点が異なる。

`Battle`ActionMapの`Cancel`(Escキー)を「ポーズ開始」のトリガーとして使うが、味方ターゲット選択中([BattleMenuManager](BattleMenuManager.md).`IsSelectingAlly`が`true`)は既存の[BattleCursorSystem](BattleCursorSystem.md).`CancelAllySelect`を優先し、ポーズは開始しない。同様に、戦闘終了演出表示中([BattleResultState](BattleResultState.md).`Result`に値が入っている)もポーズは開始しない(No.147、[戦闘終了演出(勝利・敗北)](../機能/戦闘終了演出(勝利・敗北).md)「設計判断: 結果画面表示中はポーズを開始させない」参照。レビュー指摘により追加)。

`Pause`ActionMapの入力(Move/Confirm/Cancel)はポーズ中のみ[BattleInput](BattleInput.md)側で有効化されるため、このクラス側で「ポーズ中かどうか」を追加で判定する必要はない。

## フィールド/プロパティ
- 保持フィールド無し(コンストラクタで受け取った各協働クラスへの参照はローカル変数のクロージャとして購読ハンドラ内に閉じ込め、フィールドとしては保持しない)。

## 各メソッドの解説

### コンストラクタ
- `battleInput.OnCancelEvent`を購読し、`!battleMenuManager.IsSelectingAlly.CurrentValue`かつ`battleResultState.Result.CurrentValue is null`(勝敗未確定)のときのみ`battlePauseState.Pause()`を呼ぶ。
- `battleInput.OnPauseCancelEvent`を購読し、`battlePauseMenuManager.Cancel()`へ委譲する(レビュー指摘により、直接`battlePauseState.Resume()`は呼ばなくなった。RetireConfirm画面中のEscはMainへ戻るだけで再開しないため、状態を持つ`BattlePauseMenuManager`側に判断を委ねる)。
- `battleInput.OnPauseMoveEvent`を購読し、`battlePauseMenuManager.MoveCursor(delta)`へ委譲する。
- `battleInput.OnPauseConfirmEvent`を購読し、`battlePauseMenuManager.Confirm()`へ委譲する。
- VContainerによるDI解決時に、`BattlePauseCursorSystem`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleInput: [BattleInput](BattleInput.md)(ポーズ関連の入力イベントの供給元)がDIされる。
  - battleMenuManager: [BattleMenuManager](BattleMenuManager.md)(`IsSelectingAlly`の参照元。味方ターゲット選択中はポーズを開始しない判定に使う)がDIされる。
  - battleResultState: [BattleResultState](BattleResultState.md)(`Result`の参照元。戦闘終了演出表示中はポーズを開始しない判定に使う。No.147で追加)がDIされる。
  - battlePauseState: [BattlePauseState](BattlePauseState.md)(`Pause`の呼び出し先)がDIされる。
  - battlePauseMenuManager: [BattlePauseMenuManager](BattlePauseMenuManager.md)(`MoveCursor`/`Confirm`/`Cancel`の呼び出し先)がDIされる。

## 用途
- 戦闘中、Escキー押下から一時停止の開始・ポーズメニューの操作・再開までの入力経路全体を担う。

## 協働クラス
- [BattleInput](BattleInput.md) — 入力イベント(Cancel/ポーズ用Move/Confirm/Cancel)の供給元。
- [BattleMenuManager](BattleMenuManager.md) — `IsSelectingAlly`の参照元(ポーズ開始条件の判定)。
- [BattleResultState](BattleResultState.md) — `Result`の参照元(戦闘終了演出表示中はポーズ開始しない判定に使う)。
- [BattlePauseState](BattlePauseState.md) — `Pause`の呼び出し先。
- [BattlePauseMenuManager](BattlePauseMenuManager.md) — `MoveCursor`/`Confirm`/`Cancel`の呼び出し先。
