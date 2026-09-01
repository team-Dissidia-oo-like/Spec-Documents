---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/EnemyInformation_ChildView.cs
---

# EnemyInformation_ChildView

## 概要
[EditMenu_ChildView](EditMenu_ChildView.md)を継承した、`EditMenuType.EnemyInformation`画面で敵の詳細情報(アイコン・説明テキスト)を表示し、かつテキスト領域のスクロール操作を自前で処理するChildView。

`Setup`時にアイコン・説明テキストを反映しスクロール位置をリセットするほか、`SetScrollDirection`で受け取った方向を`Update`で毎フレーム反映し、Contentのはみ出し量(`_content.rect.height - _viewport.rect.height`)でクランプしながらスクロールさせる。

## フィールド/プロパティ
- `_iconImage : Image` / `_informationText : TMP_Text` — アイコン・説明テキストの表示先。
- `_viewport : RectTransform` — スクロール表示の「窓」(RectMask2D)。
- `_content : RectTransform` — スクロールで動かす対象。上端pivotで`anchoredPosition.y = 0`が最上部。
- `_scrollSpeed : float`(デフォルト400、px/秒) — スクロール速度。
- `_scrollDirection : int` — 押下中のスクロール方向(-1:上/0:なし/1:下)。

## 各メソッドの解説

### Setup
- 渡された要素を`EnemyInformationElement`へ`as`キャストし、要素自体またはその`_enemyDataAsset`が`null`の場合はエラーログを出して処理を中断するoverrideメソッド。問題なければ`_iconImage.sprite`と`_informationText.text`を反映し、`ResetScroll`でスクロール位置を初期化する。
- [EditMenu_ParentView](EditMenu_ParentView.md).`CreateEntry`/`UpdateElements`から、EnemyInformation画面の要素生成直後・差分更新時に呼ばれる。
- 引数
  - element: 本来は`EnemyInformationElement`が渡される想定の[IEditMenuElement](IEditMenuElement.md)(表示対象の敵情報)。

### SetScrollDirection
- `_scrollDirection`フィールドを受け取った`direction`で更新するoverrideメソッド。実際のスクロール反映は`Update`で行う。
- [EditMenu_ParentView](EditMenu_ParentView.md).`UpdateScrollDirection`から、EnemyInformation画面の全要素に対して毎回呼ばれる。
- 引数
  - direction: 押下中のスクロール方向(-1:上/0:なし/1:下)。

### Update
- `_scrollDirection`が0、または`_content`/`_viewport`が未設定の場合は何もしない。それ以外は`_content.rect.height`と`_viewport.rect.height`の差から最大スクロール量を都度計算し、`_scrollDirection × _scrollSpeed × Time.deltaTime`分だけ`_content.anchoredPosition.y`を動かし、0〜最大スクロール量にClampするMonoBehaviourの毎フレーム処理。
- `Setup`時点(非アクティブな場合がある)ではContentSizeFitterの結果が確定していないため、キャッシュせずスクロール直前に都度計算する。
- Unity側から毎フレーム自動的に呼ばれる。

### ResetScroll
- `_scrollDirection`を0に戻し、`_content`が設定されていれば`_content.anchoredPosition.y`を0にリセットするprivateメソッド。
- `Setup`の末尾から、要素の内容が差し替わるたびに呼ばれる。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md) — 基底クラス。
- `EnemyInformationElement` — `Setup`でダウンキャストして参照する具象要素型(対応するクラス設計ファイルは本バッチで別途作成)。
- [EditMenu_ParentView](EditMenu_ParentView.md) — このインスタンスを生成・`Setup`/`SetScrollDirection`呼び出しする側。
