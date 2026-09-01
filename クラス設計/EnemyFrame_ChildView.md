---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/EnemyFrame_ChildView.cs
---

# EnemyFrame_ChildView

## 概要
[EditMenu_ChildView](EditMenu_ChildView.md)を継承した、`EditMenuType.Home`画面で選択中ミッションの敵キャラアイコンを表示するChildView。[HomeElement](HomeElement.md)の`_enemyDataAsset`からアイコンを取得して表示するのみの、比較的単純な表示専用クラス。

## フィールド/プロパティ
- `_iconImage : Image` — 敵キャラアイコンの表示先。

## 各メソッドの解説

### Setup
- 渡された要素を[HomeElement](HomeElement.md)へ`as`キャストし、要素自体またはその`_enemyDataAsset`が`null`の場合はエラーログを出して処理を中断するoverrideメソッド。問題なければ`_iconImage.sprite`に`homeElement._enemyDataAsset.Icon`を設定する。
- [EditMenu_ParentView](EditMenu_ParentView.md).`CreateEntry`/`UpdateElements`から、Home画面の要素生成直後・差分更新時に呼ばれる。
- 引数
  - element: 本来は[HomeElement](HomeElement.md)が渡される想定の[IEditMenuElement](IEditMenuElement.md)(選択中ミッションの敵情報を含む)。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md) — 基底クラス。
- [HomeElement](HomeElement.md) — `Setup`でダウンキャストして参照する具象要素型。
- [EditMenu_ParentView](EditMenu_ParentView.md) — このインスタンスを生成・`Setup`呼び出しする側。
