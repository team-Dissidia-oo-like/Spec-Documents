---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/Target_ChildView.cs
---

# Target_ChildView

## 概要
ターゲットカーソルを表す最小限のView(`MonoBehaviour`)。[BattleMenu_ParentView](BattleMenu_ParentView.md)がシーンにあらかじめ1つだけ配置しておいたインスタンスをInspectorで参照し、`gameObject.SetActive`で表示/非表示を切り替え、`MoveTo`で選択が変わるたびに1回だけ位置を合わせ直す(継続追従はしない)。回転演出([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2の子オブジェクト)自体はこのクラスの管理外で、独立して毎フレーム回転し続ける。

No.130設計時点ではリストUI用途(対象選択リストの1項目としてアイコン・名前を表示し、`Setup`/`SetSelected`/`_cursorRoot`を持つ)を兼ねる想定だったが、No.133実装時のレビューで「呼び出し元(`BattleMenu_ParentView`)が実際に使うのは`MoveTo`のみ」と判明したため、`_iconImage`/`_nameText`/`_cursorRoot`/`Setup`/`SetSelected`をすべて削除し、`MoveTo`専用のクラスに単純化した。味方ターゲット選択(SingleAlly)用のリスト表示としての結線は今回未実装のまま。

## フィールド/プロパティ
- `_rectTransform : RectTransform` — `Awake`でキャッシュする自身のRectTransform。`MoveTo`での`anchoredPosition`更新に使う。

## 各メソッドの解説

### Awake
- 自身のRectTransformを`_rectTransform`にキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### MoveTo
- 引数のワールド座標(+`headOffset`)を[WorldToCanvasUtility](WorldToCanvasUtility.md).Convertで`canvasRectTransform`基準のローカル座標に変換し、`_rectTransform.anchoredPosition`へ即時反映する。`LateUpdate`のような継続的な追従は行わない、1回限りの位置合わせ。
- [BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursorから、ターゲットカーソルの選択先(選択中の敵)が変わるたびに1回呼ばれる。
- 引数
  - worldPosition: 移動先のワールド座標([FieldCharacter_ParentView](FieldCharacter_ParentView.md).TryGetTransformが返すtransformの位置+headOffset)。
  - worldCamera: ワールド→スクリーン変換に使うカメラ。
  - canvasRectTransform: カーソルが属するCanvasのRectTransform。

## 協働クラス
- [RotatingIcon](RotatingIcon.md) — 子オブジェクト(TargetIcon_1/2)にアタッチされた、独立して動作する回転演出コンポーネント。
- [BattleMenu_ParentView](BattleMenu_ParentView.md) — Inspectorで割り当てたシーン上の単一インスタンスに対する`gameObject.SetActive`/`MoveTo`の呼び出し元。
- [WorldToCanvasUtility](WorldToCanvasUtility.md) — `MoveTo`内でのワールド→Canvas座標変換に使う。
