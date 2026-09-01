---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/MissionDifficulty_ChildView.cs
---

# MissionDifficulty_ChildView

## 概要
[EditMenu_ChildView](EditMenu_ChildView.md)を継承した、`EditMenuType.DifficultySelect`画面で難易度選択肢1件分のテキスト表示を担うChildView。

## フィールド/プロパティ
- `_difficultyText : TMP_Text` — 難易度名の表示先。

## 各メソッドの解説

### Setup
- 渡された要素を[DifficultySelectElement](DifficultySelectElement.md)へ`as`キャストし、失敗時はエラーログを出して処理を中断するoverrideメソッド。問題なければ`_difficultyText.text`に`difficultySelectElement._difficulty.ToString()`を設定する。
- [EditMenu_ParentView](EditMenu_ParentView.md).`CreateEntry`/`UpdateElements`から、DifficultySelect画面の要素生成直後・差分更新時に呼ばれる。
- 引数
  - element: 本来は[DifficultySelectElement](DifficultySelectElement.md)が渡される想定の[IEditMenuElement](IEditMenuElement.md)(難易度選択肢1件分の情報)。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md) — 基底クラス。
- [DifficultySelectElement](DifficultySelectElement.md) — `Setup`でダウンキャストして参照する具象要素型。
- [EditMenu_ParentView](EditMenu_ParentView.md) — このインスタンスを生成・`Setup`呼び出しする側。
