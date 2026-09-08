---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattleResult_ParentView.cs
---

# BattleResult_ParentView

## 概要
[BattleResult_ViewModel](BattleResult_ViewModel.md).`Result`を購読し、勝敗確定時に画面暗転オーバーレイ+専用の結果パネルを表示するMonoBehaviour。[BattlePause_ParentView](BattlePause_ParentView.md)と同様のCanvasGroup+DOTweenパターンを使う。シーン上にあらかじめ配置した固定のCanvasGroup/TMP_Textを直接書き換えるだけで、動的なInstantiateは行わない。

勝利/敗北で色・フェードインの質感(Ease・所要時間)を変え、かつ勝利時のみターンアイコン・HPアイコン等の他の戦闘UIを非表示にすることで演出に差を付ける(No.160)。登場アニメーションの再生完了は[BattleResult_ViewModel](BattleResult_ViewModel.md)経由で[BattleResultState](BattleResultState.md)へ通知し、演出再生中に[BattleResultManager](BattleResultManager.md)が決定入力を処理してしまわないようにする。

## フィールド/プロパティ
- `_canvasGroup : CanvasGroup`(SerializeField) — 勝敗確定まで非表示にしておくための全体CanvasGroup(初期値`alpha:0`)。
- `_dimOverlay : CanvasGroup`(SerializeField) — 画面暗転オーバーレイ(初期値`alpha:0`)。
- `_dimAlpha : float`(SerializeField、既定値`0.7f`) — 暗転時のオーバーレイのalpha。
- `_dimFadeDuration : float`(SerializeField、既定値`0.3f`) — 暗転フェードの再生時間(秒)。
- `_resultPanelCanvasGroup : CanvasGroup`(SerializeField) — WIN/LOSEを表示する専用パネル(`ResultPanel`)のCanvasGroup。フェードインに使う(初期値`alpha:0`)。
- `_resultText : TMP_Text`(SerializeField) — "WIN"/"LOSE"を表示するテキスト。
- `_victoryColor : Color`(SerializeField、既定値`Color.yellow`) — 勝利時のテキスト色。
- `_defeatColor : Color`(SerializeField、既定値`Color.gray`) — 敗北時のテキスト色。
- `_victoryFadeDuration : float`(SerializeField、既定値`0.5f`) — 勝利時、パネルがフェードインする再生時間(秒)。
- `_victoryEase : Ease`(SerializeField、既定値`Ease.OutSine`) — 勝利時のフェードインのEase。
- `_defeatFadeDuration : float`(SerializeField、既定値`0.8f`) — 敗北時、パネルがフェードインする再生時間(秒)。
- `_defeatEase : Ease`(SerializeField、既定値`Ease.InSine`) — 敗北時のフェードインのEase(勝利より緩やかな演出にする)。
- `_hideOnVictoryObjects : List<GameObject>`(SerializeField) — 勝利時のみ非表示にする他の戦闘UI(`TurnListCanvas`・`AllyStatusListCanvas`・`EnemyStatusCanvas`を割り当て)。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel.Result`を購読し、`OnResultChanged`をハンドラとして登録する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleResult_ViewModel](BattleResult_ViewModel.md)(`Result`・`NotifyPresentationComplete`を持つ)がDIされる。

### OnResultChanged
- private。`result`が`null`(未確定)なら何もしない。値が入っていれば以下を行う。
  1. `PlayerVictory`なら"WIN"、それ以外(`EnemyVictory`)なら"LOSE"を`_resultText.text`に設定し、テキスト色を`_victoryColor`/`_defeatColor`に切り替える。
  2. `_canvasGroup`を`alpha:1`/`interactable:true`/`blocksRaycasts:true`にして全体を表示状態にする。
  3. `_dimOverlay`を`_dimAlpha`まで`_dimFadeDuration`秒かけてフェードインさせる(`DOFade`)。
  4. 勝利の場合のみ、`_hideOnVictoryObjects`の各GameObjectを`SetActive(false)`で非表示にする。
  5. `_resultPanelCanvasGroup.alpha`を`0`にリセットしてから、勝利/敗北それぞれの`_victoryFadeDuration`/`_defeatFadeDuration`・`_victoryEase`/`_defeatEase`を使って`1`までフェードインさせる。
  6. 上記フェードインの`OnComplete`コールバックで`_viewModel.NotifyPresentationComplete()`を呼ぶ。
- `viewModel.Result`購読ハンドラとして、値が変化するたびに呼ばれる(実質、未確定→確定の1回のみ)。
- 引数
  - result: 購読先から渡される最新の`BattleResult?`。

## 用途
- 戦闘終了時、暗転オーバーレイ・勝敗パネル(テキスト+フェードイン演出)の表示、および勝利時の他UI非表示を担う唯一のView。

## 協働クラス
- [BattleResult_ViewModel](BattleResult_ViewModel.md) — `Result`の購読元、`NotifyPresentationComplete`の呼び出し先。

## 設計判断: バウンドするスケール演出をやめ、フェードインのみにした
当初の実装(No.160着手時点)では、勝利時に`DOScale`+`Ease.OutBack`でオーバーシュートさせる(跳ねるような)スケールイン演出にしていたが、検証時のユーザーフィードバックで「安っぽく見える」との指摘を受け、`RectTransform`のスケールアニメーションは廃止し、勝利・敗北とも`CanvasGroup`のフェードインのみに統一した。勝敗の演出差はEase・所要時間・色・(勝利時のみの)他UI非表示で表現している。

## 設計判断: 勝利時のみ他の戦闘UIを非表示にする
検証時のユーザーフィードバックで「勝利した時だけ、ターンアイコンやHPアイコン等の他のUIが見えなくなるようにしてほしい」との要望があり、`_hideOnVictoryObjects`(GameObjectリスト)を追加した。[BattlePause_ParentView](BattlePause_ParentView.md)の`_questInfoObjects`と同様、シーン上に固定配置されたGameObjectの参照をリストで持ち`SetActive`で出し入れするパターンを踏襲している。敗北時は元のUI状態を維持する(戦闘不能状態を確認できるようにするため)。対象は戦闘終了後も画面に残り続ける常設UI(`TurnListCanvas`/`AllyStatusListCanvas`/`EnemyStatusCanvas`)のみとし、元々一時的にしか表示されないUI(アビリティ一覧・ターゲットカーソル等)は対象外とした。
