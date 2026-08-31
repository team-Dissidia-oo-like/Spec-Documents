---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Turn/TurnNode.cs
---

# TurnNode

## 概要
- ターン順予測の1エントリを表すイミュータブルな値オブジェクト(`TurnNode.cs`)。[TurnOrderCalculator](TurnOrderCalculator.md).`Simulate`/`Advance`の戻り値として使われる。

## フィールド/プロパティ
- `Actor : CharacterStatus` — その手番で行動するキャラクター。
- `TurnOrder : int` — 何手先の予測かを表す番号(`Simulate`では1〜`turnCount`、`Advance`では常に`1`)。

いずれもコンストラクタでのみ設定可能な読み取り専用プロパティで、生成後の変更は不可。

## 協働クラス
- [TurnOrderCalculator](TurnOrderCalculator.md): 生成元。
- [TurnManager](TurnManager.md): `UpcomingTurns`(`IReadOnlyList<TurnNode>`)として保持・公開する。
- [Turn_ParentView](Turn_ParentView.md): ターン順ストリップの各ノードの内容(`Actor`)を表示する際に使用する。
