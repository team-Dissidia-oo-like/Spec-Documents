---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattleResult_ViewModel.cs
---

# BattleResult_ViewModel

## 概要
[BattleResultState](BattleResultState.md).`Result`を`ToReadOnlyReactiveProperty()`で中継する薄いViewModel。[BattlePause_ViewModel](BattlePause_ViewModel.md)と同型で、値の意味付け(`PlayerVictory`/`EnemyVictory`をどんなテキスト・色で表示するか)はView側([BattleResult_ParentView](BattleResult_ParentView.md))に委ねる。

`Result`の中継(State→View)に加えて、逆方向(View→State)の中継として`NotifyPresentationComplete()`を持つ。[BattleResult_ParentView](BattleResult_ParentView.md)の登場アニメーション完了通知を[BattleResultState](BattleResultState.md)へ橋渡しする役割で、Viewが直接Model層(`BattleResultState`)を参照しなくて済むようにしている。

## 各メソッドの解説

### BattleResult_ViewModel(コンストラクタ)
- publicなコンストラクタ。`battleResultState.Result`を`ToReadOnlyReactiveProperty()`し`Result`プロパティとして公開する。あわせて`battleResultState`自体をフィールドに保持し、`NotifyPresentationComplete`から参照する。
- VContainerによるDI解決時に、`BattleResult_ViewModel`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleResultState: [BattleResultState](BattleResultState.md)(`Result`の中継元、`NotifyPresentationComplete`の転送先)がDIされる。

### NotifyPresentationComplete
- `_battleResultState.NotifyPresentationComplete()`をそのまま呼ぶだけのpublicメソッド。
- [BattleResult_ParentView](BattleResult_ParentView.md)が、登場アニメーション(DOTweenのフェードイン)完了コールバックから呼ぶ。
- 引数
  - なし

## 用途
- [BattleResult_ParentView](BattleResult_ParentView.md)が`Result`を購読し、勝敗テキスト・色の表示、暗転オーバーレイ・結果パネルの表示切り替えに使う。
- [BattleResult_ParentView](BattleResult_ParentView.md)が、登場アニメーション完了を`BattleResultState`へ伝える経路として`NotifyPresentationComplete`を呼ぶ。

## 協働クラス
- [BattleResultState](BattleResultState.md) — `Result`の中継元、`NotifyPresentationComplete`の転送先。
- [BattleResult_ParentView](BattleResult_ParentView.md) — `Result`の購読元、`NotifyPresentationComplete`の呼び出し元。
