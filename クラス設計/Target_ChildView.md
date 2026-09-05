---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/Target_ChildView.cs
---

# Target_ChildView

## 概要
対象選択リストの1項目を表すView(`MonoBehaviour`)で、[TargetSelectElement](TargetSelectElement.md)が持つ対象キャラクターのアイコン・名前を表示する。選択中のみ、回転カーソル([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2から成る`_cursorRoot`)を表示することで選択位置を示す。

No.130で、[BattleMenu_ParentView](BattleMenu_ParentView.md)から敵ターゲットカーソルとして結線された。この用途では`Setup`(アイコン・名前表示)は呼ばれず、`_cursorRoot`(回転カーソル)のみをフィールド上の敵オブジェクトに重ねて表示する(`_iconImage`/`_nameText`は未使用)。カーソル位置の更新は`MoveTo`で選択が変わるたびに1回だけ行い、`LateUpdate`等による毎フレームの追従は行わない(敵オブジェクトが選択中に動くことは想定していないため)。回転演出自体は[RotatingIcon](RotatingIcon.md)が独立して毎フレーム行う。味方ターゲット選択(SingleAlly)用のリスト表示としての結線は今回未実装のまま。

## フィールド/プロパティ
- `_iconImage : Image` — 対象キャラクターのアイコン表示先(リストUI用途。No.130のカーソル用途では未使用)。
- `_nameText : TMP_Text` — 対象キャラクター名の表示先(リストUI用途。No.130のカーソル用途では未使用)。
- `_cursorRoot : GameObject` — 選択中カーソル演出のルート([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2を含む)。
- `_rectTransform : RectTransform`(No.130で追加) — `Awake`でキャッシュする自身のRectTransform。`MoveTo`での`anchoredPosition`更新に使う。

## 各メソッドの解説

### Awake(No.130で追加)
- 自身のRectTransformを`_rectTransform`にキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### Setup
- 渡された[TargetSelectElement](TargetSelectElement.md)からアイコン(`_iconImage`)と名前テキスト(`_nameText`)を表示する。
- リストUI用途を想定したメソッドで、No.130の敵ターゲットカーソル用途(フィールド上への重畳表示)では呼ばれない。
- 引数
  - element: 表示対象1件分の情報(`Target`(対象の`CharacterStatus`)を保持する[TargetSelectElement](TargetSelectElement.md))。

### SetSelected
- `isSelected`に応じて`_cursorRoot`(回転カーソル)の表示/非表示を切り替える。
- No.130では、[BattleMenu_ParentView](BattleMenu_ParentView.md)がターゲットカーソルを表示状態にする際に`true`を渡して呼ぶ。
- 引数
  - isSelected: そのインスタンスが選択中かどうかを示す真偽値。

### MoveTo(No.130で追加)
- 引数のワールド座標(+`headOffset`)を[WorldToCanvasUtility](WorldToCanvasUtility.md).Convertで`canvasRectTransform`基準のローカル座標に変換し、`_rectTransform.anchoredPosition`へ即時反映する。`LateUpdate`のような継続的な追従は行わない、1回限りの位置合わせ。
- [BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursorから、ターゲットカーソルの選択先(選択中の敵)が変わるたびに1回呼ばれる。
- 引数
  - worldPosition: 移動先のワールド座標([FieldCharacter_ParentView](FieldCharacter_ParentView.md).TryGetTransformが返すtransformの位置+headOffset)。
  - worldCamera: ワールド→スクリーン変換に使うカメラ。
  - canvasRectTransform: カーソルが属するCanvasのRectTransform。

## 協働クラス
- [TargetSelectElement](TargetSelectElement.md) — `Setup`で受け取るデータの型。
- [RotatingIcon](RotatingIcon.md) — `_cursorRoot`配下のカーソル演出コンポーネント。回転自体はこちらが独立して毎フレーム行う。
- [BattleMenuManager](BattleMenuManager.md) — 表示元データ(`EnemyTargetSelectElements`/`AllyTargetSelectElements`)の供給元。
- [BattleMenu_ParentView](BattleMenu_ParentView.md)(No.130で追加) — Inspectorで割り当てたシーン上の単一インスタンスに対する`SetActive`/`SetSelected`/`MoveTo`の呼び出し元。
- [WorldToCanvasUtility](WorldToCanvasUtility.md)(No.130で追加) — `MoveTo`内でのワールド→Canvas座標変換に使う。
