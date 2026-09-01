---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/Target_ChildView.cs
---

# Target_ChildView

## 概要
対象選択リストの1項目を表すView(`MonoBehaviour`)で、[TargetSelectElement](TargetSelectElement.md)が持つ対象キャラクターのアイコン・名前を表示する。選択中のみ、回転カーソル([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2から成る`_cursorRoot`)を表示することで選択位置を示す。

現時点ではこのクラスを呼び出すParentView等の呼び出し元はコードベース内に存在せず未結線の状態([TargetSelectElement](TargetSelectElement.md)自体は[BattleMenuManager](BattleMenuManager.md)の`EnemyTargetSelectElements`/`AllyTargetSelectElements`として既に生成されている)。

## フィールド/プロパティ
- `_iconImage : Image` — 対象キャラクターのアイコン表示先。
- `_nameText : TMP_Text` — 対象キャラクター名の表示先。
- `_cursorRoot : GameObject` — 選択中カーソル演出のルート([RotatingIcon](RotatingIcon.md)をアタッチしたTargetIcon_1/2を含む)。

## 各メソッドの解説

### Setup
- 渡された[TargetSelectElement](TargetSelectElement.md)からアイコン(`_iconImage`)と名前テキスト(`_nameText`)を表示する。
- 現時点ではこのクラスを呼び出すParentView等の呼び出し元はコードベース内に存在せず未結線の状態。
- 引数
  - element: 表示対象1件分の情報(`Target`(対象の`CharacterStatus`)を保持する[TargetSelectElement](TargetSelectElement.md))。

### SetSelected
- `isSelected`に応じて`_cursorRoot`(回転カーソル)の表示/非表示を切り替える。
- `Setup`と同様、現時点ではコードベース内に呼び出し元が存在しない。
- 引数
  - isSelected: そのインスタンスが選択中かどうかを示す真偽値。

## 協働クラス
- [TargetSelectElement](TargetSelectElement.md) — `Setup`で受け取るデータの型。
- [RotatingIcon](RotatingIcon.md) — `_cursorRoot`配下のカーソル演出コンポーネント。
- [BattleMenuManager](BattleMenuManager.md) — 表示元データ(`EnemyTargetSelectElements`/`AllyTargetSelectElements`)の供給元(現状このView自体はまだ呼び出し元と結線されていない)。
