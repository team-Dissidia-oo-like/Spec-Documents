---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/BattleMenuManager.cs
---

# BattleAbilitySelection

## 概要
[BattleMenuManager](BattleMenuManager.md)の`Confirm`/`ConfirmAlly`で確定した選択結果(アビリティ・敵ターゲット・味方ターゲット)を1つにまとめて運ぶ、読み取り専用の`readonly struct`。`BattleMenuManager.cs`の末尾に定義された、独立ファイルを持たない付随的な型。

## フィールド/プロパティ
- `Ability : AbilityDataAsset` — 確定したアビリティ。
- `EnemyTarget : CharacterStatus` — 確定した敵ターゲット。
- `AllyTarget : CharacterStatus` — 確定した味方ターゲット。`AbilityTarget.SingleAlly`以外の選択では常に`null`。

## 用途
- [BattleMenuManager](BattleMenuManager.md).`OnSelectionConfirmed`のペイロードとして発行され、[BattleLoop](BattleLoop.md).`ExecutePlayerTurnAsync`がawaitで受け取って[AbilityExecutor](AbilityExecutor.md).`Execute`へ渡す値の元になる。

## 協働クラス
- [BattleMenuManager](BattleMenuManager.md) — 生成元(`Confirm`/`ConfirmAlly`)。同一ファイルに定義。
- [AbilityDataAsset](AbilityDataAsset.md) / [CharacterStatus](CharacterStatus.md) — 各プロパティの型。
