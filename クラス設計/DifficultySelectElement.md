---
tags: [Edit, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/Elements/DifficultySelectElement.cs
---

# DifficultySelectElement

## 概要
DifficultySelect画面の1要素(Back or MissionDifficulty)を表す[IEditMenuElement](IEditMenuElement.md)実装。確定時に自身を`OnConfirmedFromDifficulty`で通知するだけの単純なデータ+通知クラス。選択対象の難易度(`_difficulty`)を保持する。

## フィールド/プロパティ
- `_difficulty : Difficulty`(読み取り専用) — この要素が表す難易度(Back種別の場合は`Difficulty.None`)。
- `_editMenuElementType : EditMenuElementType`(読み取り専用) — Back/MissionDifficultyのいずれか。
- `_menuType : EditMenuType`(読み取り専用) — 常に`DifficultySelect`固定。
- `_instanceIndex : int`(読み取り専用) — この要素の画面内での位置を表すインデックス。
- `_onConfirmed : Subject<DifficultySelectElement>`(公開名`OnConfirmedFromDifficulty`) — 確定通知イベント。

## 各メソッドの解説

### コンストラクタ
- 各プロパティを引数の値で初期化する。`_menuType`は常にDifficultySelectで固定。
- [EditMenuManager](EditMenuManager.md).`InitializeDifficulty`が画面の要素リストを生成する際に、要素の数だけ呼ばれる。
- 引数
  - difficulty: この要素が表す難易度(Back種別の場合は`Difficulty.None`)。
  - index: この要素の画面内での位置を表すインデックス。
  - editMenuElementType: Back/MissionDifficultyのいずれか。

### Confirmed
- `_onConfirmed`へ自分自身(`this`)を流す。
- [EditCursorSystem](EditCursorSystem.md).`Onconfirmed`がカーソル位置の要素として見つけた時に呼ぶ。
- 引数
  - なし

## 協働クラス
- [IEditMenuElement](IEditMenuElement.md) — 実装しているインターフェース。
- [EditMenuManager](EditMenuManager.md) — 生成元、`Confirmed`後の遷移判断元。
- [EditCursorSystem](EditCursorSystem.md) — カーソル位置に対応する要素として`Confirmed()`を呼ぶ側。
