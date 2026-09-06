---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Pause/BattlePauseMenuManager.cs
---

# BattlePauseMenuManager

## 概要
ポーズメニューの状態を管理するクラス。[BattleMenuManager](BattleMenuManager.md)と同様「選択肢の状態管理」を担うが、扱う項目数がどの画面でも固定2件の単純なリストのみである点が異なる。

`Main`(「リタイア」「戻る」)と`RetireConfirm`(リタイアの最終確認、「リタイアする」「戻る」)の2画面を持つ、同一ファイル内定義の`BattlePauseMenuState`(2値enum)で管理する。Mainで「リタイア」を確定すると即座に`BattleRetireService.Retire()`を呼ぶのではなく、一度`RetireConfirm`へ遷移し、そこで改めて確定されて初めてリタイアする(レビュー指摘により、誤操作防止の最終確認を追加)。

カーソル位置は`_cursorIndex : int`(0/1)のみで管理し、どちらの項目を指すかは`State`によって解釈が変わる(Mainなら0=リタイア/1=戻る、RetireConfirmなら0=リタイアする/1=戻る)。どちらの画面でも「安全な選択肢(戦闘を中断しない側)」を必ずindex1に統一しているため、状態遷移時のカーソルリセット先は常に`1`で揃う。

一時停止が始まるたび、`State`は必ず`Main`に、カーソル位置は必ず`1`(戻る、安全な選択肢)にリセットする。

## フィールド/プロパティ
- `_battlePauseState : BattlePauseState` / `_battleRetireService : BattleRetireService` — コンストラクタで受け取る協働クラス。`Confirm`/`Cancel`の呼び分け先。
- `_state : ReactiveProperty<BattlePauseMenuState>`(公開名`State`) — 現在表示中の画面。初期値`BattlePauseMenuState.Main`。
- `_cursorIndex : ReactiveProperty<int>`(公開名`CursorIndex`) — 現在選択中の項目(0/1)。初期値`1`。意味は`State`に依存する。

## 各メソッドの解説

### コンストラクタ
- `battlePauseState`/`battleRetireService`をフィールドに保持し、`battlePauseState.IsPaused`を購読して`true`になるたび`_state.Value`を`Main`、`_cursorIndex.Value`を`1`にリセットする。直前の状態が既に`Main`/`1`だった場合、`ReactiveProperty`は値が変化しないと購読先に通知しないため、`_state.ForceNotify()`/`_cursorIndex.ForceNotify()`をあわせて呼ぶ(`BattleInput.OnMove`のDictionary更新と同種の理由。実機検証で、これが無いと一時停止開始時にメニューが表示されない不具合が見つかったため追加。No.139)。
- VContainerによるDI解決時に、`BattlePauseMenuManager`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battlePauseState: [BattlePauseState](BattlePauseState.md)(`IsPaused`の購読元、Mainで「戻る」確定時・`Cancel`時の`Resume`呼び出し先)がDIされる。
  - battleRetireService: [BattleRetireService](BattleRetireService.md)(RetireConfirmで「リタイアする」確定時の`Retire`呼び出し先)がDIされる。

### MoveCursor
- `_cursorIndex.Value`を`0`/`1`で反転させる(項目が2件のみのため、`delta`の符号に関わらずUp/Downどちらでも切り替わる)。`State`は変更しない。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md).`OnPauseMoveEvent`購読ハンドラから呼ばれる。
- 引数
  - delta: `-1`(上)または`+1`(下)。項目が2件のみのため符号は区別せず、常に現在と逆の項目に切り替える。

### Confirm
- `_state.Value`が`Main`の場合: `_cursorIndex.Value == 0`(リタイア)なら`_state.Value`を`RetireConfirm`に進め`_cursorIndex.Value`を`1`(戻る)にリセットする。`1`(戻る)なら`_battlePauseState.Resume()`を呼ぶ。
- `_state.Value`が`RetireConfirm`の場合: `_cursorIndex.Value == 0`(リタイアする)なら`_battleRetireService.Retire()`を呼ぶ。`1`(戻る)なら`_state.Value`を`Main`に戻し`_cursorIndex.Value`を`1`(戻る)にリセットする。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md).`OnPauseConfirmEvent`購読ハンドラから呼ばれる。
- 引数
  - なし

### Cancel(レビュー指摘により追加)
- `_state.Value`が`RetireConfirm`の場合、確定前のポーズメニュー(`Main`)へ戻る(`_state.Value`を`Main`に、`_cursorIndex.Value`を`1`にリセット)。`Main`の場合、`_battlePauseState.Resume()`を呼ぶ。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md).`OnPauseCancelEvent`購読ハンドラ(ポーズ中のEscキー入力)から呼ばれる。RetireConfirm画面でのEscは「戻る」相当(1つ前の画面に戻る)として扱い、いきなり戦闘を再開はしない。
- 引数
  - なし

## 用途
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)が、ポーズ中のMove/Confirm/Cancel入力をこのクラスの各メソッド呼び出しに変換する。
- [BattlePause_ViewModel](BattlePause_ViewModel.md)経由で[BattlePause_ParentView](BattlePause_ParentView.md)が`State`/`CursorIndex`を購読し、Main/RetireConfirmどちらの画面を表示するか、および選択中の項目のハイライトを切り替える。

## 協働クラス
- [BattlePauseState](BattlePauseState.md) — Mainで「戻る」確定時・`Cancel`時の`Resume`呼び出し先。`IsPaused`購読による状態リセットの起点。
- [BattleRetireService](BattleRetireService.md) — RetireConfirmで「リタイアする」確定時の`Retire`呼び出し先。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md) — 入力をこのクラスの各メソッドへ変換する側。
