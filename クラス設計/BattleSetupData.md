---
tags: [Edit, Battle, Model]
defined_file: Assets/Project/Scripts/Battle/BattleSetupData.cs
---

# BattleSetupData

## 概要
- Edit画面で確定したパーティ編成(プレイヤー/エネミーの配置)を、Battle画面へ引き継ぐためだけのシンプルなデータコンテナ(`BattleSetupData.cs:3-13`)。
- ロジックを持たず、`Set`で書き込み、公開プロパティで読み出すだけの薄いクラス。[RootLifeTimeScope](RootLifeTimeScope.md)が`Lifetime.Singleton`で登録しているため、Edit画面とBattle画面それぞれのVContainerコンテナから解決しても常に同一インスタンスになる。これがEdit→Battleのシーン遷移をまたいだデータ受け渡しの実体。

## フィールド/プロパティ
- `Players : List<PlayerDataPositionPair>` — 配置済みプレイヤーキャラのマスターデータと配置スロットのペアのリスト。初期値は空リスト。
- `Enemies : List<EnemyDataPositionPair>` — 配置済みエネミーのマスターデータと配置スロットのペアのリスト。初期値は空リスト。
- いずれも`private set`で、外部からの書き換えは`Set`メソッド経由のみ許可する。

## メソッド
### Set(players, enemies)
- `Players`・`Enemies`をまとめて置き換える唯一の書き込み口。Edit画面側(`EditMenuManager`、本バッチのスコープ外)がSubmit操作時に1回だけ呼ぶ想定。

## 協働クラス
- [RootLifeTimeScope](RootLifeTimeScope.md): このクラスをSingletonとしてDIコンテナに登録し、シーンをまたいだ生存を保証する。
- [BattleLifetimeScope](BattleLifetimeScope.md) / [BattleMemberManager](BattleMemberManager.md): Battle画面側でこのインスタンスを解決・参照し、`CharacterStatus`群の構築元データとして読み出す。
- Edit画面側の`EditMenuManager`(本バッチのスコープ外): Submit時に`Set`を呼び出す書き込み元。
