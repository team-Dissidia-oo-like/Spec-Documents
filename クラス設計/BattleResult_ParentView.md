---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattleResult_ParentView.cs
---

# BattleResult_ParentView

## 概要
[BattleResult_ViewModel](BattleResult_ViewModel.md).`Result`を購読し、勝敗確定時にテキスト("WIN"/"LOSE")を表示するMonoBehaviour。[AllyStatus_ParentView](AllyStatus_ParentView.md)と同様のCanvasGroup制御パターン(初期値`alpha:0`、確定時に`alpha:1`/`interactable:true`/`blocksRaycasts:true`へ切り替え)を使う。シーン上にあらかじめ配置した固定のCanvasGroup/TMP_Textを直接書き換えるだけで、動的なInstantiateは行わない。

## フィールド/プロパティ
- `_canvasGroup : CanvasGroup`(SerializeField) — 勝敗確定まで非表示にしておくためのCanvasGroup(初期値`alpha:0`)。
- `_resultText : TMP_Text`(SerializeField) — "WIN"/"LOSE"を表示するテキスト。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel.Result`を購読し、`OnResultChanged`をハンドラとして登録する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleResult_ViewModel](BattleResult_ViewModel.md)(`Result`を持つ)がDIされる。

### OnResultChanged
- private。`result`が`null`(未確定)なら何もしない。値が入っていれば、`PlayerVictory`なら"WIN"、それ以外(`EnemyVictory`)なら"LOSE"を`_resultText.text`に設定し、`_canvasGroup`を`alpha:1`/`interactable:true`/`blocksRaycasts:true`にして表示する。
- `viewModel.Result`購読ハンドラとして、値が変化するたびに呼ばれる(実質、未確定→確定の1回のみ)。
- 引数
  - result: 購読先から渡される最新の`BattleResult?`。

## 用途
- 戦闘終了時、勝敗テキストの表示を担う唯一のView。

## 協働クラス
- [BattleResult_ViewModel](BattleResult_ViewModel.md) — `Result`の購読元。
