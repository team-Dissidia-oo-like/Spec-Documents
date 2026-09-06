---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Input/BattleInput.cs
---

# BattleInput

## 概要
Unity Input Systemの`PlayerInputActions`をラップし、Move(方向)・Fire・Cancel・敵ターゲットショートカット(Q/E)の入力をR3の`ReactiveProperty`/`Subject`として公開する入力アダプタ層。Move入力はVector.Up/Down/Left/Rightそれぞれの押下状態を持つDictionaryとして`_moveValue`に保持し、Fire/Cancel/敵ターゲットショートカットは`Subject`のイベントとして通知する。

[BattleCursorSystem](BattleCursorSystem.md)が`MoveValue`/`OnFireEvent`/`OnCancelEvent`/`OnEnemyTargetShortcutEvent`を購読し、メニューカーソルの移動・確定・キャンセル操作に変換する、という入力起点の役割を担う。

No.127で、敵ターゲットカーソルをQ/Eキーで直接動かすショートカット入力を追加した。Qキーで前(-1)、Eキーで次(+1)を表す`int`を`OnEnemyTargetShortcutEvent`として通知する。

No.135(ポーズ画面)で、`Pause`ActionMap(Move/Confirm/Cancel)を追加した。`Battle`/`Pause`の2つのActionMapは`SetPaused`で排他的に切り替え、常にどちらか一方のみが有効になる。ポーズ中は`Battle`側の入力(Move/Fire/Cancel/EnemyTargetShortcut)が飛んでこなくなるため、[BattleCursorSystem](BattleCursorSystem.md)側に「ポーズ中かどうか」の判定を追加する必要が無い。詳細は[ポーズ画面](../機能/ポーズ画面.md)参照。

`IDisposable`を実装し、Dispose時にコールバック解除と`PlayerInputActions`の破棄(Edit Modeテスト時は破棄せず参照をnullにするだけ)を行う。

## フィールド/プロパティ
- `_inputActions : PlayerInputActions` — Input SystemのGenerated C# Wrapperクラスのインスタンス。
- `_moveValue : ReactiveProperty<Dictionary<Vector, bool>>`(公開名`MoveValue`) — 4方向それぞれが押されているかを表すbool辞書。初期値は全方向`false`。
- `_onFire : Subject<Unit>`(公開名`OnFireEvent`) — 確定入力。
- `_onCancel : Subject<Unit>`(公開名`OnCancelEvent`) — キャンセル入力。
- `_onEnemyTargetShortcut : Subject<int>`(公開名`OnEnemyTargetShortcutEvent`) — 敵ターゲットカーソルショートカット入力。Qキーで`-1`、Eキーで`+1`を通知する。
- `_onPauseMove : Subject<int>`(公開名`OnPauseMoveEvent`、No.135で追加) — `Pause`ActionMapのMove入力。上`-1`/下`+1`を通知する。
- `_onPauseConfirm : Subject<Unit>`(公開名`OnPauseConfirmEvent`、No.135で追加) — `Pause`ActionMapの確定入力。
- `_onPauseCancel : Subject<Unit>`(公開名`OnPauseCancelEvent`、No.135で追加) — `Pause`ActionMapのキャンセル入力(Escキーでのポーズ再開に使う)。
- `_disposables : CompositeDisposable` — 上記R3オブジェクトのまとめ役。

## 各メソッドの解説

### コンストラクタ
- `PlayerInputActions`をインスタンス化し、Move(performed/canceled)/Fire(performed)/Cancel(performed)/`EnemyTargetPrev`・`EnemyTargetNext`(Q/Eキーにそれぞれ割り当てたButton Action、performed)、および`Pause`ActionMapのMove/Confirm/Cancel(いずれもperformed、No.135で追加)の各コールバックを登録してから`Enable()`する。`Enable()`は`PlayerInputActions`アセット全体(`Battle`/`Pause`両ActionMap)を対象にするため、コンストラクタの最後で改めて`_inputActions.Pause.Disable()`を呼び、初期状態は`Battle`のみ有効にする。

### OnMove
- Move入力(performed/canceled)を受け取り、`context.ReadValue<Vector2>()`のx/y符号からUp/Down/Left/Rightそれぞれの真偽値を算出して`_moveValue`の中身(Dictionary)を書き換えるprivateなコールバック。`ForceNotify()`で辞書の中身書き換えを購読者に通知する。
- コンストラクタで`_inputActions.Battle.Move.performed`/`canceled`に登録され、Input System側が入力デバイスの状態変化を検知した際に自動的に呼ばれる。
- 引数
  - context: Input Systemから渡されるコールバックコンテキスト。`ReadValue<Vector2>()`でスティック/十字キーの入力ベクトルを取得するのに使う。

### OnFire / OnCancel
- それぞれ`_onFire.OnNext(Unit.Default)`/`_onCancel.OnNext(Unit.Default)`を発火するだけの薄いprivateコールバック。
- コンストラクタで`_inputActions.Battle.Fire.performed`/`Cancel.performed`に登録され、対応するボタン入力時にInput Systemから自動的に呼ばれる。
- 引数
  - context: Input Systemから渡されるコールバックコンテキスト(値は使用せず、呼ばれたこと自体をイベントとして流すのみ)。

### OnEnemyTargetPrev / OnEnemyTargetNext
- `EnemyTargetPrev`(Qキー)/`EnemyTargetNext`(Eキー)それぞれに登録された、薄いprivateコールバック。`_onEnemyTargetShortcut.OnNext(delta)`を発火する(`OnEnemyTargetPrev`は`-1`、`OnEnemyTargetNext`は`+1`を固定で渡す)。
- コンストラクタで`_inputActions.Battle.EnemyTargetPrev.performed`/`EnemyTargetNext.performed`にそれぞれ登録され、対応するキー入力時にInput Systemから自動的に呼ばれる。
- 引数
  - context: Input Systemから渡されるコールバックコンテキスト(値は使用せず、呼ばれたこと自体をイベントとして流すのみ)。

### OnPauseMove(No.139で追加)
- `Pause`ActionMapのMove入力(performed)を受け取り、`context.ReadValue<Vector2>()`の`y`符号のみを見て上`-1`/下`+1`を`_onPauseMove.OnNext`で発行するprivateなコールバック。`x`(左右)は判定に使わない。`Pause`ActionMap側のMoveバインドも上下(`<Keyboard>/w`/`<Keyboard>/s`)のみとし、当初あった左右バインド(`a`/`d`)はレビュー指摘により削除した。
- コンストラクタで`_inputActions.Pause.Move.performed`に登録され、`Pause`ActionMapが有効な間(一時停止中)の入力デバイス状態変化時に自動的に呼ばれる。
- 引数
  - context: Input Systemから渡されるコールバックコンテキスト。`ReadValue<Vector2>()`で入力ベクトルを取得するのに使う。

### OnPauseConfirm / OnPauseCancel(No.139で追加)
- それぞれ`_onPauseConfirm.OnNext(Unit.Default)`/`_onPauseCancel.OnNext(Unit.Default)`を発火するだけの薄いprivateコールバック。
- コンストラクタで`_inputActions.Pause.Confirm.performed`/`Cancel.performed`に登録され、対応するボタン入力(Enter/Esc)時にInput Systemから自動的に呼ばれる。
- 引数
  - context: Input Systemから渡されるコールバックコンテキスト(値は使用せず、呼ばれたこと自体をイベントとして流すのみ)。

### SetPaused(No.135で追加)
- `isPaused`が`true`なら`_inputActions.Battle.Disable()`→`_inputActions.Pause.Enable()`の順に、`false`なら`_inputActions.Pause.Disable()`→`_inputActions.Battle.Enable()`の順に呼び、2つのActionMapを排他的に切り替える。
- [BattlePauseState](BattlePauseState.md).`Pause`/`Resume`から呼ばれる。
- 引数
  - isPaused: `Battle`ActionMapを無効化し`Pause`ActionMapを有効化するなら`true`、逆なら`false`。

### Dispose
- 登録した各コールバックを解除し、`PlayerInputActions`をDisable/Disposeする(`Application.isPlaying`が`false`の場合はEdit Modeテスト等での安全のためDisposeせず参照をnullにするだけ)。`_moveValue`/`_onFire`/`_onCancel`/`_onEnemyTargetShortcut`/`_onPauseMove`/`_onPauseConfirm`/`_onPauseCancel`も`CompositeDisposable`経由でまとめて破棄する。
- `BattleInput`を保持するDIコンテナ(VContainerのLifetimeScope破棄時など)、またはこれを直接管理するオブジェクトの破棄時に呼ばれる想定。
- 引数
  - なし

## 協働クラス
- [BattleCursorSystem](BattleCursorSystem.md) — `MoveValue`/`OnFireEvent`/`OnCancelEvent`/`OnEnemyTargetShortcutEvent`の唯一の購読元。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)(No.135で追加) — `OnCancelEvent`/`OnPauseMoveEvent`/`OnPauseConfirmEvent`/`OnPauseCancelEvent`の購読元。
- [BattlePauseState](BattlePauseState.md)(No.135で追加) — `SetPaused`の唯一の呼び出し元。
