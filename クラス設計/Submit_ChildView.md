---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/Submit_ChildView.cs
---

# Submit_ChildView

## 概要
[EditMenu_ChildView](EditMenu_ChildView.md)を継承した、「決定」ボタン用の表示専用ChildView。表示内容が常に固定のため、`Setup`では何も行わない空実装のみを持つ。[Back_ChildView](Back_ChildView.md)と同じ設計パターン。

## 各メソッドの解説

### Setup
- 何も行わない空実装のoverrideメソッド。表示が固定のため、渡された`IEditMenuElement`の内容を反映する処理は不要という判断。
- [EditMenu_ParentView](EditMenu_ParentView.md)の`CreateEntry`/`UpdateElements`から、他のChildView同様に要素の生成直後・差分更新時に呼ばれる。
- 引数
  - element: 呼び出し元から渡される[IEditMenuElement](IEditMenuElement.md)(このクラスでは未使用)。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md) — 基底クラス。
- [EditMenu_ParentView](EditMenu_ParentView.md) — このインスタンスを生成・`Setup`呼び出しする側。
- [IEditMenuElement](IEditMenuElement.md) — `Setup`の引数型(このクラスでは未使用)。
- [Back_ChildView](Back_ChildView.md) — 同じ設計パターン(表示固定・Setup空実装)を持つ姉妹クラス。
