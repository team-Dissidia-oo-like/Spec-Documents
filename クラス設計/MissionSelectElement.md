---
tags: [Edit, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/Elements/MissionSelectElement.cs
---

# MissionSelectElement

## 概要
MissionSelect画面の1要素(MissionFrame)を表す[IEditMenuElement](IEditMenuElement.md)実装。確定時に自身を`OnConfirmedFromMissionSelect`で通知するだけの単純なデータ+通知クラス。選択対象のミッションデータ(`_missionData`)を保持する。

## フィールド/プロパティ
- `_missionData : MissionDataAsset`(読み取り専用) — この要素が表すミッションデータ。
- `_editMenuElementType : EditMenuElementType`(読み取り専用) — この要素の種別(現状MissionFrame固定で呼ばれる)。
- `_menuType : EditMenuType`(読み取り専用) — 常に`MissionSelect`固定。
- `_instanceIndex : int`(読み取り専用) — この要素の画面内での位置を表すインデックス。
- `_onConfirmed : Subject<MissionSelectElement>`(公開名`OnConfirmedFromMissionSelect`) — 確定通知イベント。

## 各メソッドの解説

### コンストラクタ
- 各プロパティを引数の値で初期化する。`_menuType`は常にMissionSelectで固定。
- [EditMenuManager](EditMenuManager.md).`InitializeMissionSelect`が画面の要素リストを生成する際に、要素の数だけ呼ばれる。
- 引数
  - missionDataAsset: この要素が表すミッションデータ。
  - index: この要素の画面内での位置を表すインデックス。
  - editMenuElementType: この要素の種別(現状MissionFrame固定で呼ばれる)。

### Confirmed
- `_onConfirmed`へ自分自身(`this`)を流す。
- [EditCursorSystem](EditCursorSystem.md).`Onconfirmed`がカーソル位置の要素として見つけた時に呼ぶ。
- 引数
  - なし

## 協働クラス
- [IEditMenuElement](IEditMenuElement.md) — 実装しているインターフェース。
- [EditMenuManager](EditMenuManager.md) — 生成元、`Confirmed`後の遷移判断元。
- [EditCursorSystem](EditCursorSystem.md) — カーソル位置に対応する要素として`Confirmed()`を呼ぶ側。
- `MissionDataAsset` — `_missionData`の型(対応するクラス設計ファイルは未作成)。
