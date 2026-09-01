---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/Elements/AbilitySelectElement.cs
---

# AbilitySelectElement

## 概要
アビリティ選択リストの1要素を表す、単純な読み取り専用データ保持クラス。`AbilityDataAsset`本体と、そのリスト内でのインデックス(カーソル位置と対応させるための番号)の2つだけをコンストラクタで受け取り保持する。

[BattleMenuManager](BattleMenuManager.md)の`StartSelection`が手番キャラの`Abilities`一覧からこのクラスのリストを組み立て、[BattleCursorSystem](BattleCursorSystem.md)が持つカーソルインデックスと`BattleMenuManager.Confirm`が受け取ったインデックスを突き合わせる際の橋渡しに使われる。

## フィールド/プロパティ
- `Ability : AbilityDataAsset` — このリスト項目が表すアビリティ本体。
- `Index : int` — リスト内でのインデックス。カーソル位置との対応付けに使う。

## 用途
- [BattleMenuManager](BattleMenuManager.md).`StartSelection`が、手番キャラの`Abilities`をインデックス付きでこのクラスのリストへ変換し、`AbilitySelectElements`として公開する。
- `BattleMenuManager.Confirm`は、[BattleCursorSystem](BattleCursorSystem.md)から渡された`abilityIndex`と`Index`が一致する要素を`FirstOrDefault`で検索し、対応する`Ability`を選択確定に使う。

## 協働クラス
- [BattleMenuManager](BattleMenuManager.md) — 構築元であり、`Index`によるカーソル位置との突き合わせを行う側。
- [BattleCursorSystem](BattleCursorSystem.md) — カーソルインデックスの供給元。
- [AbilitySelect_ChildView](AbilitySelect_ChildView.md) — このクラスを`Setup`で受け取り表示する側。
