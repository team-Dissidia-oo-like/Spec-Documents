---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/Target_ChildView.cs
---

# Target_ChildView

## 概要
対象選択リストの1項目を表すView(`MonoBehaviour`)で、[TargetSelectElement](TargetSelectElement.md)が持つ対象キャラクターのアイコン・名前を表示する。選択中のみ、回転カーソル([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2から成る`_cursorRoot`)を表示することで選択位置を示す。

No.130で、[EnemyStatus_ChildView](EnemyStatus_ChildView.md)と同様の`SetTrackingTarget`+`LateUpdate`を追加し、[BattleMenu_ParentView](BattleMenu_ParentView.md)から敵ターゲットカーソルとして結線された。この用途では`Setup`(アイコン・名前表示)は呼ばれず、`_cursorRoot`(回転カーソル)のみをフィールド上の敵オブジェクトに重ねて表示する(`_iconImage`/`_nameText`は未使用)。味方ターゲット選択(SingleAlly)用のリスト表示としての結線は今回未実装のまま。

## フィールド/プロパティ
- `_iconImage : Image` — 対象キャラクターのアイコン表示先(リストUI用途。No.130のフィールド追従用途では未使用)。
- `_nameText : TMP_Text` — 対象キャラクター名の表示先(リストUI用途。No.130のフィールド追従用途では未使用)。
- `_cursorRoot : GameObject` — 選択中カーソル演出のルート([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2を含む)。
- `_rectTransform : RectTransform`(No.130で追加) — `Awake`でキャッシュする自身のRectTransform。`LateUpdate`での`anchoredPosition`更新に使う。
- `_target : Transform`(No.130で追加) — 追従先(敵の3Dオブジェクト)。`SetTrackingTarget`で設定されるまでは`null`で、`LateUpdate`は何もしない。
- `_canvasRectTransform : RectTransform` / `_worldCamera : Camera` / `_headOffset : Vector3`(いずれもNo.130で追加) — `SetTrackingTarget`で設定される、追従計算に使うCanvas・カメラ・オフセット。

## 各メソッドの解説

### Awake(No.130で追加)
- 自身のRectTransformを`_rectTransform`にキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### Setup
- 渡された[TargetSelectElement](TargetSelectElement.md)からアイコン(`_iconImage`)と名前テキスト(`_nameText`)を表示する。
- リストUI用途を想定したメソッドで、No.130の敵ターゲットカーソル用途(フィールド上への追従表示)では呼ばれない。
- 引数
  - element: 表示対象1件分の情報(`Target`(対象の`CharacterStatus`)を保持する[TargetSelectElement](TargetSelectElement.md))。

### SetSelected
- `isSelected`に応じて`_cursorRoot`(回転カーソル)の表示/非表示を切り替える。
- No.130では、[BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursorから、追従先を設定するタイミングで`true`を渡して呼ばれる。
- 引数
  - isSelected: そのインスタンスが選択中かどうかを示す真偽値。

### SetTrackingTarget(No.130で追加)
- フィールド上の追従先(`target`)・追従計算に使うCanvasのRectTransform・カメラ・オフセットを設定する。設定されるまで`LateUpdate`での追従処理は行われない。
- [BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursorから、ターゲットカーソルの追従先(選択中の敵)が変わるたびに呼ばれる。
- 引数
  - target: [FieldCharacter_ParentView](FieldCharacter_ParentView.md).TryGetTransformが返す、選択中の敵の3Dオブジェクトのtransform。
  - canvasRectTransform: カーソルが属するCanvasのRectTransform。
  - worldCamera: ワールド→スクリーン変換に使うカメラ。
  - headOffset: 敵オブジェクトのワールド座標からのオフセット。

### LateUpdate(No.130で追加)
- `_target`が設定されていれば、そのワールド座標(+`_headOffset`)を[WorldToCanvasUtility](WorldToCanvasUtility.md).Convertで`_canvasRectTransform`基準のローカル座標に変換し、`_rectTransform.anchoredPosition`へ反映する。未設定の間は何もしない。
- Unityのライフサイクルにより毎フレーム自動的に呼ばれる。
- 引数
  - なし

## 協働クラス
- [TargetSelectElement](TargetSelectElement.md) — `Setup`で受け取るデータの型。
- [RotatingIcon](RotatingIcon.md) — `_cursorRoot`配下のカーソル演出コンポーネント。
- [BattleMenuManager](BattleMenuManager.md) — 表示元データ(`EnemyTargetSelectElements`/`AllyTargetSelectElements`)の供給元。
- [BattleMenu_ParentView](BattleMenu_ParentView.md)(No.130で追加) — `SetSelected`/`SetTrackingTarget`の呼び出し元。
- [WorldToCanvasUtility](WorldToCanvasUtility.md)(No.130で追加) — `LateUpdate`内でのワールド→Canvas座標変換に使う。
