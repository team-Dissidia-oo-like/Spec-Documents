---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattlePause_ParentView.cs
---

# BattlePause_ParentView

## 概要
[BattlePause_ViewModel](BattlePause_ViewModel.md).`IsPaused`の変化に応じて、画面暗転オーバーレイ・ポーズメニュー(リタイア/戻る)・クエスト情報オブジェクトの表示/非表示を切り替えるMonoBehaviour。[Target_ChildView](Target_ChildView.md)と同様、シーンにあらかじめ配置した固定インスタンスを`SetActive`で出し入れする方式を取り、動的なInstantiate/Destroyはしない(表示項目が「リタイア」「戻る」の2件で固定のため)。

一時停止中は`Time.timeScale = 0`になるため、通常のDOTweenアニメーション(タイムスケールに追従)はすべて停止する。このView自身の表示/非表示フェードだけは、他の演出が停止していても正常に再生できるよう`SetUpdate(UpdateType.Normal, true)`(isIndependentUpdate)を指定してタイムスケールの影響を受けないようにする([ポーズ画面](../機能/ポーズ画面.md)「概要」参照)。

クエスト情報オブジェクトはTextMeshProコンポーネントを1つ持つだけの簡易オブジェクト(`AbilityNameObject_View`と同程度の最小構成)を想定し、ポーズメニューの表示/非表示と常に同じタイミングで出し入れする。

## フィールド/プロパティ
- `_dimOverlay : CanvasGroup` — 画面全体を暗転させるオーバーレイ。`alpha`を0⇔`_dimAlpha`でフェードする。
- `_dimAlpha : float` — 暗転時の`_dimOverlay.alpha`目標値。
- `_menuRoot : GameObject` — ポーズメニュー(「リタイア」「戻る」の2項目)のルート。シーンにあらかじめ配置済みのインスタンスをInspectorで割り当てる。
- `_menuItemTexts : List<TMP_Text>`(2件、`BattlePauseMenuItem`の`Retire`/`Resume`順) — メニュー項目のテキスト。選択中の項目のみハイライト color/フォントを変更する。
- `_questInfoObject : GameObject` — クエスト情報表示オブジェクト(TMPコンポーネントを1つ持つだけの簡易オブジェクト)。シーンにあらかじめ配置済みのインスタンスをInspectorで割り当てる。
- `_fadeDuration : float` — `_dimOverlay`のフェード所要時間(秒)。
- `_viewModel : BattlePause_ViewModel` — `Construct`でDI注入される協働クラス。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel`をフィールドに保持し、`IsPaused`を`OnPauseChanged`に、`CursorIndex`を`UpdateCursorHighlight`にそれぞれ購読させる。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattlePause_ViewModel](BattlePause_ViewModel.md)(`IsPaused`/`CursorIndex`の供給元)がDIされる。

### OnPauseChanged
- private。`isPaused`が`true`の場合、`_menuRoot`/`_questInfoObject`を`SetActive(true)`にした上で`_dimOverlay.alpha`を0→`_dimAlpha`へ`DOFade`(`SetUpdate(UpdateType.Normal, true)`)でフェードインする。`false`の場合、`_dimAlpha`→0へフェードアウトし、完了時(`OnComplete`)に`_menuRoot`/`_questInfoObject`を`SetActive(false)`にする。
- `Construct`内で購読した`viewModel.IsPaused`の値が変化するたびに呼ばれる。
- 引数
  - isPaused: 一時停止中かどうか([BattlePause_ViewModel](BattlePause_ViewModel.md).`IsPaused`の最新値)。

### UpdateCursorHighlight
- private。`_menuItemTexts`のうち`cursorIndex`に対応する要素のみハイライト表示にし、それ以外は通常表示に戻す。
- `Construct`内で購読した`viewModel.CursorIndex`の値が変化するたびに呼ばれる。
- 引数
  - cursorIndex: 選択中の項目([BattlePause_ViewModel](BattlePause_ViewModel.md).`CursorIndex`の最新値)。

## 協働クラス
- [BattlePause_ViewModel](BattlePause_ViewModel.md) — 表示元データ(`IsPaused`/`CursorIndex`)の供給元。
