---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/RotatingIcon.cs
---

# RotatingIcon

## 概要
アタッチされたGameObjectをZ軸周りに一定角速度で回転させ続けるだけの、単純な演出専用コンポーネント。速度(`_degreesPerSecond`、絶対値)と方向(`_direction`、`Clockwise`/`CounterClockwise`のenum)を分けてInspectorで指定でき、`Update`で毎フレーム`_direction`に応じた符号を掛けて`transform.Rotate`に渡す。

No.133実装時に、当初の符号付き`_degreesPerSecond`(正負で方向を表す)から、速度と方向を分離したフィールドに変更した(ターゲットカーソル用のプレハブ作成時、Inspector上で回転方向を明示的に指定したいという要望のため)。

## フィールド/プロパティ
- `_degreesPerSecond : float` — 1秒あたりの回転角度(度、絶対値)。`[SerializeField]`でInspectorから調整する。
- `_direction : RotationDirection`(private enum、`Clockwise`/`CounterClockwise`) — 回転方向。`[SerializeField]`でInspectorから選択する。

## 各メソッドの解説

### Update
- `_direction`が`Clockwise`なら`-1`、`CounterClockwise`なら`+1`を符号とし、`符号 * _degreesPerSecond * Time.deltaTime`分だけ自身の`transform`をZ軸周りに回転させる。
- Unityのライフサイクルにより毎フレーム自動的に呼ばれる。
- 引数
  - なし

## 用途
- [Target_ChildView](Target_ChildView.md)の子オブジェクト(TargetIcon_1/TargetIcon_2)にそれぞれ逆方向の`_direction`でアタッチされ、互いに逆回転させることで対象選択カーソルの二重リング演出を作る。

## 協働クラス
- [Target_ChildView](Target_ChildView.md) — このコンポーネントを子オブジェクトのカーソル演出としてアタッチしている側。
