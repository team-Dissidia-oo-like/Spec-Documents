---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Result/BattleResultService.cs
---

# BattleResultService

## 概要
戦闘終了演出の確定入力を受けた際、Editシーンへ遷移するクラス。[BattleRetireService](BattleRetireService.md)と同型で、`ReturnToEdit`1メソッドのみを持つ。`Time.timeScale`の復帰処理は行わない(戦闘終了時点でポーズ中である想定が無いため)。

Editシーンの名前(`"Edit"`)は[BattleRetireService](BattleRetireService.md)と同様、Build Settingsに登録済みのシーン名をそのまま定数として持つ(共有定数化はしない。両クラスの遷移先が将来分岐する可能性を残すため)。

## フィールド/プロパティ
- `EditSceneName : const string`(`"Edit"`) — 遷移先のEditシーン名。

## 各メソッドの解説

### ReturnToEdit
- `SceneManager.LoadSceneAsync(EditSceneName, LoadSceneMode.Single)`を呼ぶ。
- [BattleResultManager](BattleResultManager.md)が、決定入力を受けかつ勝敗確定済みの場合に呼ぶ。
- 引数
  - なし

## 用途
- [BattleResultManager](BattleResultManager.md)が呼ぶ、戦闘終了演出からのBattle→Editのシーン遷移の唯一の実行者。

## 協働クラス
- [BattleResultManager](BattleResultManager.md) — `ReturnToEdit`の唯一の呼び出し元。
