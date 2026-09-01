---
tags: [Edit, View, 基底クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/EditMenu_ChildView.cs
---

# EditMenu_ChildView

## 概要
Edit画面の各メニュー要素(1ミッション、1キャラクター枠、1難易度、…)に対応する具象ChildView(MonoBehaviour)が継承する抽象基底クラス。[EditMenu_ParentView](EditMenu_ParentView.md)は`_instanceIndex`ごとにこのクラス型でインスタンスを保持・操作し、具象型を意識せずに済むようにする。具象クラスは`Setup`内で受け取った`IEditMenuElement`を自分の担当する具象要素型(`HomeElement`/`MissionSelectElement`など)へダウンキャストして描画する。

## 主なフィールド
- `_image`(`Image`)/`_onImage`(`Sprite`)/`_offImage`(`Sprite`) — 選択ハイライト用。`SetSelected`でこの2枚のスプライトを差し替える。ハイライト表示自体は基底クラスが共通で担い、具象クラス側で個別実装する必要はない。

## 公開メンバー
- `Setup(IEditMenuElement element)`(`abstract`) — [EditMenu_ParentView](EditMenu_ParentView.md)の`CreateEntry`/`UpdateElements`から、生成直後および同一プレハブでの差分更新時に呼ばれる。各具象クラスが自分の担当型へキャストして内容を反映する契約。
- `SetSelected(bool isSelected)`(`virtual`) — `_image.sprite`を`_onImage`/`_offImage`で切り替えるだけ。[EditMenu_ParentView](EditMenu_ParentView.md)の`UpdateSelection`が現在画面の全ChildViewに対して毎回呼ぶ。
- `SetScrollDirection(int direction)`(`virtual`, 既定は何もしない) — EnemyInformation画面向けのフック。[EditMenu_ParentView](EditMenu_ParentView.md)の`UpdateScrollDirection`がEnemyInformation画面の全ChildViewへ毎回呼ぶが、既定実装は空なので、本文スクロールを実際に扱う具象ChildView(このバッチの対象外)側でオーバーライドする想定。

## 協働クラス
- [EditMenu_ParentView](EditMenu_ParentView.md): このクラス型でInstantiate結果を保持し、`Setup`/`SetSelected`/`SetScrollDirection`を呼び出す唯一の呼び出し元。
- [IEditMenuElement](IEditMenuElement.md): `Setup`の引数型。具象ChildViewはこれを自分の担当する具象要素型へダウンキャストする。
- [CharacterFrame_ChildView](CharacterFrame_ChildView.md) / [MissionFrame_ChildView](MissionFrame_ChildView.md): このクラスを継承する具象クラスの例。ほかにも難易度選択・キャラクター選択・EnemyFrame・EnemyInformation・Submit・Back向けの具象ChildViewが存在するが、このバッチの対象外。
