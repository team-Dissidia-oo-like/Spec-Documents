---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattlePause_ParentView.cs
---

# BattlePause_ParentView

## 概要
[BattlePause_ViewModel](BattlePause_ViewModel.md).`IsPaused`/`State`/`CursorIndex`の変化に応じて、画面暗転オーバーレイ・ポーズメニュー(Main: リタイア/戻る、RetireConfirm: リタイアの最終確認)・クエスト情報オブジェクトの表示/非表示を切り替えるMonoBehaviour。[Target_ChildView](Target_ChildView.md)と同様、シーンにあらかじめ配置した固定インスタンスを`SetActive`で出し入れする方式を取り、動的なInstantiate/Destroyはしない(表示項目がどの画面も2件で固定のため)。

一時停止中は`Time.timeScale = 0`になるため、通常のDOTweenアニメーション(タイムスケールに追従)はすべて停止する。このView自身の表示/非表示フェードだけは、他の演出が停止していても正常に再生できるよう`SetUpdate(UpdateType.Normal, true)`(isIndependentUpdate)を指定してタイムスケールの影響を受けないようにする([ポーズ画面](../機能/ポーズ画面.md)「概要」参照)。フェード所要時間はレビュー指摘により`_fadeDuration`としてInspectorで指定できるようにしている。

クエスト情報は、TextMeshProコンポーネントを1つずつ持つだけの簡易オブジェクト(`AbilityNameObject_View`と同程度の最小構成)を2つ想定する(レビュー指摘により、表示内容の作り込み自体は今回のスコープ内。ただし作り込みと言っても各オブジェクトをシーン上の狙った座標にあらかじめ配置しておく程度で、実行時に座標を計算するコードは書かない)。ポーズメニュー(Main画面)の表示/非表示と常に同じタイミングで出し入れし、RetireConfirm画面では非表示のままにする。

Mainで「リタイア」を確定すると`State`が`RetireConfirm`に変わる(レビュー指摘で追加された最終確認画面)。このViewはMain用の`_menuRoot`とRetireConfirm用の`_retireConfirmRoot`を`State`に応じて排他的に切り替えるだけで、遷移自体の判断はすべて[BattlePauseMenuManager](BattlePauseMenuManager.md)側(Model層)が行う。

## フィールド/プロパティ
- `_dimOverlay : CanvasGroup` — 画面全体を暗転させるオーバーレイ。`alpha`を0⇔`_dimAlpha`でフェードする。
- `_dimAlpha : float` — 暗転時の`_dimOverlay.alpha`目標値。
- `_fadeDuration : float` — `_dimOverlay`のフェード所要時間(秒、Inspectorで指定。レビュー指摘によりOnPauseChangedの`DOFade`呼び出しに明示的に使用する)。
- `_menuRoot : GameObject` — Mainのポーズメニュー(「リタイア」「戻る」の2項目)のルート。シーンにあらかじめ配置済みのインスタンスをInspectorで割り当てる。
- `_menuItemTexts : List<TMP_Text>`(2件、index0=リタイア/index1=戻る) — Mainメニュー項目のテキスト。選択中の項目のみハイライト表示にする。
- `_retireConfirmRoot : GameObject`(レビュー指摘により追加) — RetireConfirmの最終確認メニュー(「リタイアする」「戻る」)のルート。シーンにあらかじめ配置済みのインスタンスをInspectorで割り当てる。
- `_retireConfirmItemTexts : List<TMP_Text>`(2件、index0=リタイアする/index1=戻る、レビュー指摘により追加) — RetireConfirmメニュー項目のテキスト。
- `_questInfoObjects : List<GameObject>`(2件、レビュー指摘により追加) — クエスト情報表示オブジェクト。各インスタンスはシーン上にあらかじめ配置済み(座標はTransformで直接指定済み)で、Inspectorで割り当てる。
- `_highlightColor : Color`(初期値黄色、実装時に追加) — 選択中の項目に適用する文字色。Inspectorで変更可能。
- `_viewModel : BattlePause_ViewModel` — `Construct`でDI注入される協働クラス。
- `_menuItemNormalColors` / `_retireConfirmItemNormalColors : List<Color>`(実装時に追加) — 非選択時に戻す元の文字色。`Construct`時に`_menuItemTexts`/`_retireConfirmItemTexts`の初期色をキャッシュしておく(Inspectorで個別に設定された色を保持するため、単純に白へ戻す等はしない)。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel`をフィールドに保持し、`_menuItemTexts`/`_retireConfirmItemTexts`各要素の現在の`color`を`_menuItemNormalColors`/`_retireConfirmItemNormalColors`にキャッシュする。その上で`IsPaused`を`OnPauseChanged`に、`State`/`CursorIndex`をそれぞれ`UpdateMenuVisibility`/`UpdateCursorHighlight`に購読させる。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattlePause_ViewModel](BattlePause_ViewModel.md)(`IsPaused`/`State`/`CursorIndex`の供給元)がDIされる。

### OnPauseChanged
- private。`isPaused`が`true`の場合、`UpdateMenuVisibility(_viewModel.State.CurrentValue)`を直接呼んでMain/RetireConfirmいずれかのメニューを表示した上で、`_questInfoObjects`各要素を`SetActive(true)`にし、`_dimOverlay.alpha`を0→`_dimAlpha`へ`DOFade(_dimAlpha, _fadeDuration)`(`SetUpdate(UpdateType.Normal, true)`)でフェードインする。`false`の場合、**先に**`_menuRoot`/`_retireConfirmRoot`/`_questInfoObjects`各要素を`SetActive(false)`にしてから`DOFade(0f, _fadeDuration)`で暗転をフェードアウトする(ユーザー指摘により、当初の「フェードアウト完了後に非表示」から順序を変更。戦闘再開時にメニューを即座に消す見た目にするため)。
  - `UpdateMenuVisibility`を`OnPauseChanged(true)`から直接呼ぶ理由(実装時の変更): 当初は`viewModel.State`の変化購読のみに任せていたが、`BattlePauseMenuManager`が一時停止開始時に`State`をMainへリセットする際、直前から値が変わらないケースがあり、そのタイミングでは`BattlePause_ViewModel.IsPaused`側のミラー更新がまだ済んでいない可能性がある(自動コードレビューで指摘)。`IsPaused`/`State`間のReactiveProperty伝播順序に依存しないよう、`IsPaused`自身のコールバック内から直接`UpdateMenuVisibility`を呼ぶ形にした。
- `Construct`内で購読した`viewModel.IsPaused`の値が変化するたびに呼ばれる。
- 引数
  - isPaused: 一時停止中かどうか([BattlePause_ViewModel](BattlePause_ViewModel.md).`IsPaused`の最新値)。

### UpdateMenuVisibility(レビュー指摘により追加)
- private。`state`が`Main`なら`_menuRoot`を`SetActive(true)`・`_retireConfirmRoot`を`SetActive(false)`に、`RetireConfirm`ならその逆にする。一時停止していない間(`viewModel.IsPaused.CurrentValue`が`false`)に呼ばれた場合は何もしない(`OnPauseChanged`のフェードアウトで両方非表示になった状態を上書きしないため)。最後に、表示が切り替わった時点のカーソル位置で`UpdateCursorHighlight(_viewModel.CursorIndex.CurrentValue)`を呼び直し、ハイライトを必ず再適用する(実装時の追加。`CursorIndex`自体の値が変化しない画面遷移(例: RetireConfirmでカーソル1のまま「戻る」を確定しMainへ戻る)では`CursorIndex`の購読だけに任せるとハイライトが更新されないため)。
- `Construct`内で購読した`viewModel.State`の値が変化するたびに呼ばれるほか、`OnPauseChanged(true)`からも直接呼ばれる。
- 引数
  - state: 表示すべき画面([BattlePause_ViewModel](BattlePause_ViewModel.md).`State`の最新値)。

### UpdateCursorHighlight
- private。`viewModel.State.CurrentValue`が`Main`なら`_menuItemTexts`/`_menuItemNormalColors`を、`RetireConfirm`なら`_retireConfirmItemTexts`/`_retireConfirmItemNormalColors`を対象に、`cursorIndex`に対応する要素のみ`fontStyle`を`Bold`・`color`を`_highlightColor`にし、それ以外は`fontStyle`を`Normal`・`color`をキャッシュ済みの元の色に戻す(ユーザー指摘により、太字だけでなく文字色でも選択中の項目を強調するよう変更)。
- `Construct`内で購読した`viewModel.CursorIndex`の値が変化するたびに呼ばれるほか、`UpdateMenuVisibility`からも直接呼ばれる。
- 引数
  - cursorIndex: 選択中の項目のインデックス([BattlePause_ViewModel](BattlePause_ViewModel.md).`CursorIndex`の最新値)。

## 協働クラス
- [BattlePause_ViewModel](BattlePause_ViewModel.md) — 表示元データ(`IsPaused`/`State`/`CursorIndex`)の供給元。
