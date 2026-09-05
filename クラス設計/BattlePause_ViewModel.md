---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattlePause_ViewModel.cs
---

# BattlePause_ViewModel

## 概要
[BattlePauseState](BattlePauseState.md)が持つ一時停止フラグ、および[BattlePauseMenuManager](BattlePauseMenuManager.md)が持つポーズメニューの画面状態・カーソル位置を、コンストラクタで`ReadOnlyReactiveProperty`に変換してそのままViewへ中継する薄いViewModel(既存の[BattleMenu_ViewModel](BattleMenu_ViewModel.md)と同じ位置付け)。

## フィールド/プロパティ
- `IsPaused : ReadOnlyReactiveProperty<bool>` — [BattlePauseState](BattlePauseState.md).`IsPaused`をそのまま変換したもの。
- `State : ReadOnlyReactiveProperty<BattlePauseMenuState>` — [BattlePauseMenuManager](BattlePauseMenuManager.md).`State`をそのまま変換したもの。Main(ポーズメニュー)/RetireConfirm(リタイア最終確認)のどちらを表示するかの判定に使う。
- `CursorIndex : ReadOnlyReactiveProperty<int>` — [BattlePauseMenuManager](BattlePauseMenuManager.md).`CursorIndex`をそのまま変換したもの。

## 各メソッドの解説

### コンストラクタ
- publicなコンストラクタ。`battlePauseState.IsPaused`/`battlePauseMenuManager.State`/`battlePauseMenuManager.CursorIndex`をそれぞれ`ToReadOnlyReactiveProperty()`で変換し、同名プロパティに格納する。
- VContainerによるDI解決時に、`BattlePause_ViewModel`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battlePauseState: [BattlePauseState](BattlePauseState.md)(`IsPaused`の中継元)がDIされる。
  - battlePauseMenuManager: [BattlePauseMenuManager](BattlePauseMenuManager.md)(`State`/`CursorIndex`の中継元)がDIされる。

## 協働クラス
- [BattlePauseState](BattlePauseState.md) — `IsPaused`の中継元。
- [BattlePauseMenuManager](BattlePauseMenuManager.md) — `State`/`CursorIndex`の中継元。
- [BattlePause_ParentView](BattlePause_ParentView.md) — このViewModelを購読する唯一のView。
