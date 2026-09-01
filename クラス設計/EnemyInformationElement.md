---
tags: [Edit, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/Elements/EnemyInformationElement.cs
---

# EnemyInformationElement

## 概要
EnemyInformation画面の1要素(Back or EnemyInformation)を表す[IEditMenuElement](IEditMenuElement.md)実装。確定時に自身を`OnConfirmedFromEnemyInformation`で通知するだけの単純なデータ+通知クラス。EnemyInformation種別の場合は表示対象の敵データ(`_enemyDataAsset`)を保持する。

## フィールド/プロパティ
- `_editMenuElementType : EditMenuElementType`(読み取り専用) — Back/EnemyInformationのいずれか。
- `_menuType : EditMenuType`(読み取り専用) — 常に`EnemyInformation`固定。
- `_instanceIndex : int`(読み取り専用) — この要素の画面内での位置を表すインデックス。
- `_enemyDataAsset : EnemyDataAsset`(デフォルト`null`) — EnemyInformation種別の場合に表示する敵データ(Back種別では`null`)。
- `_onConfirmed : Subject<EnemyInformationElement>`(公開名`OnConfirmedFromEnemyInformation`) — 確定通知イベント。

## 各メソッドの解説

### コンストラクタ
- 各プロパティを引数の値で初期化する。`_menuType`は常にEnemyInformationで固定。`enemyDataAsset`が`null`でなければ`_enemyDataAsset`へ設定する。
- [EditMenuManager](EditMenuManager.md).`InitializeEnemyInformation`が画面の要素リストを生成する際に、要素の数だけ呼ばれる。
- 引数
  - editMenuElementType: Back/EnemyInformationのいずれか。
  - index: この要素の画面内での位置を表すインデックス。
  - enemyDataAsset: EnemyInformation種別の場合に表示する敵データ(Back種別では`null`)。

### Confirmed
- `_onConfirmed`へ自分自身(`this`)を流す。
- [EditCursorSystem](EditCursorSystem.md).`Onconfirmed`がカーソル位置の要素として見つけた時に呼ぶ。
- 引数
  - なし

## 協働クラス
- [IEditMenuElement](IEditMenuElement.md) — 実装しているインターフェース。
- [EditMenuManager](EditMenuManager.md) — 生成元、`Confirmed`後の遷移判断元。
- [EditCursorSystem](EditCursorSystem.md) — カーソル位置に対応する要素として`Confirmed()`を呼ぶ側。
- [EnemyDataAsset](EnemyDataAsset.md) — `_enemyDataAsset`の型。
- [EnemyInformation_ChildView](EnemyInformation_ChildView.md) — この要素をダウンキャストして表示する側。
