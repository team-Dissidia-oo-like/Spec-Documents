---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattleResult_ViewModel.cs
---

# BattleResult_ViewModel

## 概要
[BattleResultState](BattleResultState.md).`Result`を`ToReadOnlyReactiveProperty()`でそのまま中継するだけの薄いViewModel。[BattlePause_ViewModel](BattlePause_ViewModel.md)と同型で、値の意味付け(`PlayerVictory`/`EnemyVictory`をどんなテキストで表示するか)はView側([BattleResult_ParentView](BattleResult_ParentView.md))に委ねる。

## 各メソッドの解説

### BattleResult_ViewModel(コンストラクタ)
- publicなコンストラクタ。`battleResultState.Result`を`ToReadOnlyReactiveProperty()`し`Result`プロパティとして公開する。
- VContainerによるDI解決時に、`BattleResult_ViewModel`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleResultState: [BattleResultState](BattleResultState.md)(`Result`の中継元)がDIされる。

## 用途
- [BattleResult_ParentView](BattleResult_ParentView.md)が`Result`を購読し、勝敗テキストの表示・CanvasGroupの表示切り替えに使う。

## 協働クラス
- [BattleResultState](BattleResultState.md) — `Result`の中継元。
- [BattleResult_ParentView](BattleResult_ParentView.md) — `Result`の購読元。
