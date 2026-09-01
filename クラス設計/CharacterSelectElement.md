---
tags: [Edit, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/Elements/CharacterSelectElement.cs
---

# CharacterSelectElement

## 概要
CharacterSelect画面の1要素(Back or Character)を表す[IEditMenuElement](IEditMenuElement.md)実装。確定時に自身を`OnConfirmedFromCharacterSelect`で通知するだけの単純なデータ+通知クラス。

Character種別の場合は対象プレイヤーデータ(`_playerData`)と、他のSlotに既に割り当て済みかを表す`_isAlreadySelected`を持つ。

## フィールド/プロパティ
- `_editMenuElementType : EditMenuElementType`(読み取り専用) — Back/Characterのいずれか。
- `_menuType : EditMenuType`(読み取り専用) — 常に`CharacterSelect`固定。
- `_instanceIndex : int`(読み取り専用) — この要素の画面内での位置を表すインデックス。
- `_playerData : PlayerDataAsset`(デフォルト`null`) — Character種別の場合に表示・保持するプレイヤーデータ(Back種別では`null`)。
- `_isAlreadySelected : bool`(読み取り専用) — 他のSlotに既に割り当て済みかどうか。`true`の場合は選択不可としてグレーアウト対象。
- `_onConfirmed : Subject<CharacterSelectElement>`(公開名`OnConfirmedFromCharacterSelect`) — 確定通知イベント。

## 各メソッドの解説

### コンストラクタ
- 各プロパティを引数の値で初期化する。`_menuType`は常にCharacterSelectで固定。`playerDataAsset`が`null`でなければ`_playerData`へ設定する。
- [EditMenuManager](EditMenuManager.md).`InitializeCharacterSelect`が画面の要素リストを生成する際に、要素の数だけ呼ばれる。
- 引数
  - editMenuElementType: Back/Characterのいずれか。
  - index: この要素の画面内での位置を表すインデックス。
  - playerDataAsset: Character種別の場合に表示・保持するプレイヤーデータ(Back種別では`null`)。
  - isAlreadySelected: 他のSlotに既に割り当て済みかどうか(`true`ならグレーアウト対象)。

### Confirmed
- `_onConfirmed`へ自分自身(`this`)を流す。
- [EditCursorSystem](EditCursorSystem.md).`Onconfirmed`がカーソル位置の要素として見つけた時に呼ぶ。
- 引数
  - なし

## 協働クラス
- [IEditMenuElement](IEditMenuElement.md) — 実装しているインターフェース。
- [EditMenuManager](EditMenuManager.md) — 生成元、`Confirmed`後の遷移判断元。
- [EditCursorSystem](EditCursorSystem.md) — カーソル位置に対応する要素として`Confirmed()`を呼ぶ側。
- [Character_ChildView](Character_ChildView.md) — この要素をダウンキャストして表示する側。
