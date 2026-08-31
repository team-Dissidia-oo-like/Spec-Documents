---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/EditInput.cs
---

# EditInput

## 概要
- Unity Input System(`PlayerInputActions`)の生イベントを、R3の`ReactiveProperty`/`Subject`に変換して公開する薄いアダプタ。Edit画面の他Modelクラスは全てこのクラス経由で入力を取得し、Input Systemを直接触ることはない([EditCursorSystem](EditCursorSystem.md)がこのクラスを購読している唯一の例)。
- `IDisposable`を実装し、シーン終了時などに`PlayerInputActions`の購読解除とDisposeを行う。

## 主なフィールド
- `_inputActions`(`PlayerInputActions`) — Input SystemのGenerated C# Wrapperクラスのインスタンス。
- `_moveValue`(`ReactiveProperty<Dictionary<Vector, bool>>`, 公開名`MoveValue`) — 4方向(`Vector.Up/Down/Left/Right`、このファイル内で定義されたenum)それぞれが押されているかを表すbool辞書(`EditInput.cs:10-16`)。単純なVector2ではなく方向ごとのbool辞書にしているのは、[EditCursorSystem](EditCursorSystem.md)側で「上下と左右を独立に見る」「特定方向だけ判定する」処理がしやすいようにするためと見られる。
- `_onFire`(`Subject<Unit>`, 公開名`OnFireEvent`) — 確定入力。
- `_onCancel`(`Subject<Unit>`, 公開名`OnCancelEvent`) — キャンセル入力。
- `_disposables`(`CompositeDisposable`) — 上記R3オブジェクトのまとめ役。

## 各メソッドの解説

### コンストラクタ
- `PlayerInputActions`をインスタンス化し、Move(performed/canceled)/Fire(performed)/Cancel(performed)の各コールバックを登録してから`Enable()`する。

### OnMove
- `context.ReadValue<Vector2>()`のx/y符号から4方向のboolを算出して`_moveValue`の中身(Dictionary)を書き換え、`_moveValue.ForceNotify()`で明示的に再通知する。Dictionaryの中身だけを書き換えるとReactivePropertyの参照比較では変更が検知されないための対処。

### OnFire / OnCancel
- それぞれ`_onFire.OnNext(Unit.Default)`/`_onCancel.OnNext(Unit.Default)`を発火するだけの薄いハンドラ。

### Dispose (`EditInput.cs:75-100`)
- `_inputActions.Disable()`と各コールバックの購読解除を行った上で、`Application.isPlaying`かどうかで破棄方法を分岐している。プレイ中は`_inputActions.Dispose()`をそのまま呼ぶが、Editモード(テスト実行時など)はUnityEditorの安全な破棄ルールに任せるため参照を`null`に落とすだけに留めている。

## 協働クラス
- [EditCursorSystem](EditCursorSystem.md): `MoveValue`/`OnFireEvent`/`OnCancelEvent`の唯一の購読元。
