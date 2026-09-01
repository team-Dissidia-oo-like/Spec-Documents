---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/Elements/TargetSelectElement.cs
---

# TargetSelectElement

## 概要
対象選択リスト(敵ターゲット/味方ターゲット共通)の1要素を表す、単純な読み取り専用データ保持クラス。`CharacterStatus`本体と、そのリスト内でのインデックスの2つだけをコンストラクタで受け取り保持する。[AbilitySelectElement](AbilitySelectElement.md)の対象選択版に相当する。

[BattleMenuManager](BattleMenuManager.md).`StartSelection`/`Confirm`が敵陣営・味方陣営の生存キャラクターからこのクラスのリストを組み立て、[BattleCursorSystem](BattleCursorSystem.md)が持つカーソルインデックスと突き合わせる際の橋渡しに使われる。

## フィールド/プロパティ
- `Target : CharacterStatus` — このリスト項目が表す対象キャラクター。
- `Index : int` — リスト内でのインデックス。カーソル位置との対応付けに使う。

## 用途
- [BattleMenuManager](BattleMenuManager.md).`StartSelection`が敵陣営かつ生存中のキャラから、`Confirm`が味方陣営かつ生存中のキャラから、それぞれこのクラスのリストを構築し`EnemyTargetSelectElements`/`AllyTargetSelectElements`として公開する。
- `BattleMenuManager.Confirm`/`ConfirmAlly`は、[BattleCursorSystem](BattleCursorSystem.md)から渡されたカーソルインデックスと`Index`が一致する要素を`FirstOrDefault`で検索し、対応する`Target`を選択確定に使う。

## 協働クラス
- [BattleMenuManager](BattleMenuManager.md) — 構築元であり、`Index`によるカーソル位置との突き合わせを行う側。
- [BattleCursorSystem](BattleCursorSystem.md) — カーソルインデックスの供給元。
- [Target_ChildView](Target_ChildView.md) — このクラスを`Setup`で受け取り表示する側(現状未結線)。
- [AbilitySelectElement](AbilitySelectElement.md) — 同じ設計パターンを持つアビリティ選択版。
