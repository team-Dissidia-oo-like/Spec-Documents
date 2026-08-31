---
tags: [Edit, Battle, MasterSO]
defined_file: Assets/Project/Scripts/MasterSO/Mission/MissionDataAsset.cs
---

# MissionDataAsset

## 概要
- ミッション(戦闘マップ選択の1エントリ)を表すマスターデータ用ScriptableObject。`[CreateAssetMenu]`でアセットとして作成する(`MissionDataAsset.cs:6-21`)。
- Edit→Battleのシーン遷移において、遷移先シーン名(`BattleSceneName`)をミッションごとに持つ点が設計上の要点。1つの`Battle`シーンに固定せず、ミッションアセット側で遷移先を指定できる構成になっている。

## フィールド/プロパティ
- `id : string`(`[ReadOnly]`、`private`、`Id`で公開) — `OnValidate`で未設定なら`Guid.NewGuid()`を自動採番する一意識別子。インスペクター上では読み取り専用表示。
- `Name : string` — ミッション名。
- `BattleSceneName : string` — Edit画面のSubmit操作時にロードするBattleシーンの名前。ミッションごとに異なるBattleシーンへ遷移させたい場合の切り替え口。
- `DifficultyEnemyPairs : List<DifficultyEnemyPair>` — 難易度ごとの出現エネミー構成のリスト。

## 付随する型
- `enum Difficulty` — `None` / `Normal` / `Hard`。
- `struct DifficultyEnemyPair` — `difficulty : Difficulty`と`enemies : List<EnemyDataAsset>`のペア。難易度選択に応じて、どのエネミー群を[BattleSetupData](BattleSetupData.md).`Enemies`へ渡すかを決めるための構成データ。

## 協働クラス
- [MissionDatabase](MissionDatabase.md): このアセットの一覧を保持・検索するデータベース層(本バッチのスコープ外だが whitelist に含まれるためリンク)。
- [BattleSetupData](BattleSetupData.md): Edit画面での選択結果として、`DifficultyEnemyPairs`から選ばれたエネミー群が渡る先。
- [MissionManager](MissionManager.md): Edit画面でこのアセットを参照してミッション選択・Submit時のシーン遷移(`BattleSceneName`の利用)を行う想定の呼び出し元。
