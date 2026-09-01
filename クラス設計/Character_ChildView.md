---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/Character_ChildView.cs
---

# Character_ChildView

## 概要
[EditMenu_ChildView](EditMenu_ChildView.md)を継承した、`EditMenuType.CharacterSelect`画面でキャラクター選択候補1件分の見た目(アイコン・空枠表示・選択済みグレーアウト)を担うChildView。

[CharacterSelectElement](CharacterSelectElement.md)の`_playerData`の有無で空枠/アイコン表示を切り替え、さらに`_isAlreadySelected`(他スロットに割当済みか)に応じてアイコンの色をグレー/白に切り替える。

## フィールド/プロパティ
- `_iconImage : Image` — キャラクターアイコンの表示先。
- `_emptySlotIndicator : GameObject` — 空枠表示用オブジェクト。

## 各メソッドの解説

### Setup
- 渡された要素を[CharacterSelectElement](CharacterSelectElement.md)へ`as`キャストし、失敗時はエラーログを出して処理を中断するoverrideメソッド。
- `_playerData`が`null`なら空枠表示(`_emptySlotIndicator`を有効化、`_iconImage`を無効化)、そうでなければアイコンを表示し、`_isAlreadySelected`に応じてアイコンの色を`Color.gray`/`Color.white`に切り替える。
- [EditMenu_ParentView](EditMenu_ParentView.md).`CreateEntry`/`UpdateElements`から、CharacterSelect画面の要素生成直後・差分更新時に呼ばれる。
- 引数
  - element: 本来は[CharacterSelectElement](CharacterSelectElement.md)が渡される想定の[IEditMenuElement](IEditMenuElement.md)(キャラクター選択候補1件分の情報)。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md) — 基底クラス。
- [CharacterSelectElement](CharacterSelectElement.md) — `Setup`でダウンキャストして参照する具象要素型。
- [EditMenu_ParentView](EditMenu_ParentView.md) — このインスタンスを生成・`Setup`呼び出しする側。
