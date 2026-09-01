---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/AbilitySelect_ChildView.cs
---

# AbilitySelect_ChildView

## 概要
アビリティ選択リストの1項目を表すView(`MonoBehaviour`)。[AbilitySelectElement](AbilitySelectElement.md)が持つ`AbilityDataAsset`の名前を`_nameText`に表示し、選択状態を背景フレーム画像(`_onImage`/`_offImage`)の切り替えで表現するだけの、末端の描画専用コンポーネント。選択ロジックやカーソル管理は持たない。

非表示演出時に「どのインスタンスが選択されたアビリティか」を[BattleMenu_ParentView](BattleMenu_ParentView.md)側が判定できるよう、設定済みの`AbilityDataAsset`を`Ability`プロパティとして公開する。

## フィールド/プロパティ
- `_frameImage : Image` / `_onImage : Sprite` / `_offImage : Sprite` — 選択状態のハイライト表示に使う`[SerializeField]`。
- `_nameText : TMP_Text` — アビリティ名の表示先。
- `RectTransform : RectTransform`(読み取り専用) — 自身の`transform`を`RectTransform`にキャストして返す。
- `Ability : AbilityDataAsset`(読み取り専用) — `Setup`で受け取った要素の`Ability`を保持・公開する。非表示演出で「どのインスタンスが選択されたアビリティか」を[BattleMenu_ParentView](BattleMenu_ParentView.md)が判定するために公開している。

## 各メソッドの解説

### Setup
- 渡された`AbilitySelectElement`から`AbilityDataAsset`を`Ability`に保持し、名前テキスト(`_nameText`)に`element.Ability.Name`を表示する。
- [BattleMenu_ParentView](BattleMenu_ParentView.md)の`ShowAbilityElements`(新規表示時、インスタンス生成直後)、`UpdateAbilityElements`(表示中に中身だけ差し替える場合)から呼ばれる。
- 引数
  - element: [BattleMenu_ViewModel](BattleMenu_ViewModel.md)の`AbilitySelectElements`が供給する、表示すべきアビリティ1件分の情報([AbilitySelectElement](AbilitySelectElement.md))。

### SetSelected
- `isSelected`に応じて背景フレーム画像(`_frameImage.sprite`)を選択中(`_onImage`)/非選択(`_offImage`)に切り替える。
- [BattleMenu_ParentView](BattleMenu_ParentView.md)の`UpdateSelection`(フォーカス・カーソル移動のたび全項目を塗り直す)、`HideAbilityElements`(非表示演出開始時に選択項目を確定させる)から呼ばれる。
- 引数
  - isSelected: そのインスタンスがカーソル位置と一致し、かつアビリティにフォーカスが当たっているかどうかを[BattleMenu_ParentView](BattleMenu_ParentView.md)側で判定済みの真偽値。

## 協働クラス
- [AbilitySelectElement](AbilitySelectElement.md) — `Setup`で受け取るデータの型。
- [BattleMenu_ParentView](BattleMenu_ParentView.md) — このViewの生成・`Setup`/`SetSelected`呼び出し元。
- [BattleMenu_ViewModel](BattleMenu_ViewModel.md) — 表示元データ(`AbilitySelectElements`)の供給元。
