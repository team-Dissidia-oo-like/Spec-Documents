---
tags: [Battle, View, 新API]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/RotatingIcon.cs
---

# RotatingIcon

## 概要
アタッチされたGameObjectをZ軸周りに一定角速度で回転させ続けるだけの、単純な演出専用コンポーネント。`_degreesPerSecond`(デフォルト60)は`Update`で毎フレーム`Time.deltaTime`倍して`transform.Rotate`に渡すのみで、それ以外のロジックは持たない。

## フィールド/プロパティ
- `_degreesPerSecond : float` — 1秒あたりの回転角度(度)。`[SerializeField]`でInspectorから調整する。

## 各メソッドの解説

### Update
- `_degreesPerSecond * Time.deltaTime`分だけ、自身の`transform`をZ軸周りに回転させる。
- Unityのライフサイクルにより毎フレーム自動的に呼ばれる。
- 引数
  - なし

## 用途
- `Target_ChildView`の対象選択カーソル(`_cursorRoot`)配下にある2つのアイコン(TargetIcon_1/TargetIcon_2)にそれぞれ符号違いの`_degreesPerSecond`でアタッチされ、互いに逆回転させることで対象選択カーソルの二重リング演出を作る。

## 協働クラス
- `Target_ChildView` — このコンポーネントをカーソル演出としてアタッチしている側(対応するクラス設計ファイルは未作成)。
