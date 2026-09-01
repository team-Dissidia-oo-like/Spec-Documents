---
tags: [Edit, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/Elements/HomeElement.cs
---

# HomeElement

## 概要
Home画面の1要素(Back/CharacterFrame/EnemyFrame/Submit)を表す[IEditMenuElement](IEditMenuElement.md)実装。確定時に自身を`OnConfirmedFromHome`で通知するだけの単純なデータ+通知クラス。

CharacterFrame種別はプレイヤーデータ(`_playerDataAsset`)、EnemyFrame種別は敵データ(`_enemyDataAsset`)を保持する。`_playerDataAsset`は[EditMenuManager](EditMenuManager.md).`SetPlayer`から後から書き換えられる可変フィールドでもある。struct `PlayerDataPositionPair`/`EnemyDataPositionPair`(`EditMemberManager.cs`定義)への変換元データとしても使われる。

## フィールド/プロパティ
- `_editMenuElementType : EditMenuElementType`(読み取り専用) — Back/CharacterFrame/EnemyFrame/Submitのいずれか。
- `_enemyDataAsset : EnemyDataAsset`(デフォルト`null`) — EnemyFrame種別の場合に表示する敵データ(他種別では`null`)。
- `_playerDataAsset : PlayerDataAsset`(デフォルト`null`) — CharacterFrame種別の場合に割り当てられているプレイヤーデータ(未割り当て/他種別では`null`)。[EditMenuManager](EditMenuManager.md).`SetPlayer`から後から書き換えられる。
- `_menuType : EditMenuType`(読み取り専用) — 常に`Home`固定。
- `_instanceIndex : int`(読み取り専用) — この要素の画面内での位置を表すインデックス。
- `_onConfirmed : Subject<HomeElement>`(公開名`OnConfirmedFromHome`) — 確定通知イベント。

## 各メソッドの解説

### コンストラクタ
- 各プロパティを引数の値で初期化する。`_menuType`は常にHomeで固定。`enemyDataAsset`/`playerDataAsset`がそれぞれ`null`でなければ対応フィールドへ設定する。
- [EditMenuManager](EditMenuManager.md).`InitializeHome`が画面の要素リストを生成する際に、要素の数だけ呼ばれる。
- 引数
  - editMenuElementType: Back/CharacterFrame/EnemyFrame/Submitのいずれか。
  - index: この要素の画面内での位置を表すインデックス。
  - playerDataAsset: CharacterFrame種別の場合に割り当てられているプレイヤーデータ(未割り当て/他種別では`null`)。
  - enemyDataAsset: EnemyFrame種別の場合に表示する敵データ(他種別では`null`)。

### Confirmed
- `_onConfirmed`へ自分自身(`this`)を流す。
- [EditCursorSystem](EditCursorSystem.md).`Onconfirmed`がカーソル位置の要素として見つけた時、または[EditMenuManager](EditMenuManager.md)が直接呼ぶ場合に呼ばれる。
- 引数
  - なし

## 協働クラス
- [IEditMenuElement](IEditMenuElement.md) — 実装しているインターフェース。
- [EditMenuManager](EditMenuManager.md) — 生成元、`_playerDataAsset`書き換え元、`Confirmed`後の遷移判断元。
- [EditCursorSystem](EditCursorSystem.md) — カーソル位置に対応する要素として`Confirmed()`を呼ぶ側。
- [PlayerDataAsset](PlayerDataAsset.md) / [EnemyDataAsset](EnemyDataAsset.md) — 各フィールドの型。
- [EnemyFrame_ChildView](EnemyFrame_ChildView.md) — この要素をダウンキャストして表示する側。
