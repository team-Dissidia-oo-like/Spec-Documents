---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Pause/BattleRetireService.cs
---

# BattleRetireService

## 概要
ポーズメニューで「リタイア」が確定した際、Editシーンへ遷移するクラス。[Edit→Battleシーン遷移仕組み](../機能/Edit→Battleシーン遷移仕組み.md)の逆方向にあたるが、[BattleSetupData](BattleSetupData.md)の読み出し・書き込みは行わない(Editシーン側は次回Submit時に改めて`Set`されるため、リタイア時点でのクリアは不要と判断)。

Editシーンの名前(`"Edit"`)はBuild Settingsに登録済みのシーン名をそのまま定数として持つ。[MissionDataAsset](MissionDataAsset.md).`BattleSceneName`のようなアセット経由の設定は行わない(Editシーンは戦闘シーンと異なりミッションによって変わらない単一のシーンのため)。

## フィールド/プロパティ
- `EditSceneName : const string`(`"Edit"`) — 遷移先のEditシーン名。

## 各メソッドの解説

### Retire
- `Time.timeScale = 1f`を実行してから(ポーズ中に呼ばれた場合でも、Editシーン側がスケール0のまま遷移してしまわないための安全策)、`SceneManager.LoadSceneAsync(EditSceneName, LoadSceneMode.Single)`を呼ぶ。
- [BattlePauseMenuManager](BattlePauseMenuManager.md).`Confirm`(「リタイア」選択時)から呼ばれる。
- 引数
  - なし

## 用途
- [BattlePauseMenuManager](BattlePauseMenuManager.md)が「リタイア」確定時に呼ぶ、Battle→Editのシーン遷移の唯一の実行者。

## 協働クラス
- [BattlePauseMenuManager](BattlePauseMenuManager.md) — `Retire`の唯一の呼び出し元。
