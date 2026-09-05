---
tags: [Battle, View, Helper]
defined_file: Assets/Project/Scripts/Battle/Views/WorldToCanvasUtility.cs
---

# WorldToCanvasUtility

## 概要
- ワールド座標をCanvasのローカル座標へ変換する処理をまとめたstaticユーティリティ。`Camera.WorldToScreenPoint`と`RectTransformUtility.ScreenPointToLocalPointInRectangle`の組み合わせを1メソッドに集約する。
- [EnemyStatus_ChildView](EnemyStatus_ChildView.md)の頭上追従表示(LateUpdateでの毎フレーム変換)、[DamagePopup_ParentView](DamagePopup_ParentView.md)のダメージポップアップ位置決め、[Target_ChildView](Target_ChildView.md)のターゲットカーソル位置合わせ(いずれも生成時点/選択変化時点の1回の変換、No.130でTarget_ChildViewからの利用を追加)から呼ばれる。3Dオブジェクトの位置をUIへ反映する箇所は今後もバフ・デバフアイコン表示などで増える見込みのため、個々のクラスに同じ変換ロジックを重複させず共通化した。

## フィールド・メソッド
```csharp
public static class WorldToCanvasUtility
{
    // worldPositionをworldCameraでスクリーン座標に変換し、さらにcanvasRectTransform基準のローカル座標に変換して返す
    public static Vector2 Convert(Vector3 worldPosition, Camera worldCamera, RectTransform canvasRectTransform)
    {
        var screenPoint = worldCamera.WorldToScreenPoint(worldPosition);
        RectTransformUtility.ScreenPointToLocalPointInRectangle(canvasRectTransform, screenPoint, null, out var localPoint);
        return localPoint;
    }
}
```

## 各メソッドの解説

### Convert
- ワールド座標を、指定したカメラ・Canvasを基準にローカル座標(anchoredPositionにそのまま設定できる値)へ変換して返すpublic staticメソッド。
- EnemyStatus_ChildView.LateUpdateから毎フレーム、DamagePopup_ParentView.SpawnPopupから生成のたびに、Target_ChildView.MoveTo(No.130で追加)から選択が変わるたびに呼ばれる。
- 引数
  - worldPosition: 変換したい対象のワールド座標(頭上オフセットを加算済みの値)
  - worldCamera: ワールド→スクリーン変換に使うカメラ
  - canvasRectTransform: 変換先CanvasのRectTransform

`WorldToCanvasUtility.cs:7-12`

## 未実装として残っている部分
特になし。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
