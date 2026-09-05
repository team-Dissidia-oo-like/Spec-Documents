---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Pause/BattlePauseMenuManager.cs
---

# BattlePauseMenuManager

## 概要
ポーズメニュー(「リタイア」「戻る」の2項目)のカーソル位置と確定処理を管理するクラス。[BattleMenuManager](BattleMenuManager.md)と同様「選択肢の状態管理」を担うが、項目数が固定2件の単純なリストのみを扱うため、State A/B のような画面遷移は持たない。

同一ファイル内に、選択項目を表す`BattlePauseMenuItem`(`Retire`/`Resume`の2値enum)を定義する。

一時停止が始まるたび、カーソル位置は必ず`Resume`(戻る、安全な選択肢)にリセットする。

## フィールド/プロパティ
- `_battlePauseState : BattlePauseState` / `_battleRetireService : BattleRetireService` — コンストラクタで受け取る協働クラス。`Confirm`の呼び分け先。
- `_cursorIndex : ReactiveProperty<BattlePauseMenuItem>`(公開名`CursorIndex`) — 現在選択中の項目。初期値`BattlePauseMenuItem.Resume`。

## 各メソッドの解説

### コンストラクタ
- `battlePauseState`/`battleRetireService`をフィールドに保持し、`battlePauseState.IsPaused`を購読して`true`になるたび`_cursorIndex.Value`を`BattlePauseMenuItem.Resume`にリセットする。
- VContainerによるDI解決時に、`BattlePauseMenuManager`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battlePauseState: [BattlePauseState](BattlePauseState.md)(`IsPaused`の購読元、「戻る」確定時の`Resume`呼び出し先)がDIされる。
  - battleRetireService: [BattleRetireService](BattleRetireService.md)(「リタイア」確定時の`Retire`呼び出し先)がDIされる。

### MoveCursor
- `_cursorIndex.Value`を`Retire`/`Resume`の2値で反転させる(項目が2件のみのため、`delta`の符号に関わらずUp/Downどちらでも切り替わる)。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md).`OnPauseMoveEvent`購読ハンドラから呼ばれる。
- 引数
  - delta: `-1`(上)または`+1`(下)。項目が2件のみのため符号は区別せず、常に現在と逆の項目に切り替える。

### Confirm
- `_cursorIndex.Value`が`Resume`なら`_battlePauseState.Resume()`を、`Retire`なら`_battleRetireService.Retire()`を呼ぶ。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md).`OnPauseConfirmEvent`購読ハンドラから呼ばれる。
- 引数
  - なし

## 用途
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)が、ポーズ中のMove/Confirm入力をこのクラスの各メソッド呼び出しに変換する。
- [BattlePause_ViewModel](BattlePause_ViewModel.md)経由で[BattlePause_ParentView](BattlePause_ParentView.md)が`CursorIndex`を購読し、選択中の項目のハイライトを切り替える。

## 協働クラス
- [BattlePauseState](BattlePauseState.md) — 「戻る」確定時の`Resume`呼び出し先。`IsPaused`購読によるカーソルリセットの起点。
- [BattleRetireService](BattleRetireService.md) — 「リタイア」確定時の`Retire`呼び出し先。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md) — 入力をこのクラスの各メソッドへ変換する側。
