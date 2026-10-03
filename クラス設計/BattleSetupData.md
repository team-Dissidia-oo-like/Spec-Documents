---
tags: [Edit, Battle, Model]
defined_file: Assets/Project/Scripts/Battle/BattleSetupData.cs
---

# BattleSetupData

## 概要
- Edit画面で確定したパーティ編成(プレイヤー/エネミーの配置)と、選択されたミッションを、Battle画面へ引き継ぐためだけのシンプルなデータコンテナ(`BattleSetupData.cs:3-22`)。
- ロジックを持たず、`Set`/`SetMission`で書き込み、公開プロパティで読み出すだけの薄いクラス。[RootLifeTimeScope](RootLifeTimeScope.md)が`Lifetime.Singleton`で登録しているため、Edit画面とBattle画面それぞれのVContainerコンテナから解決しても常に同一インスタンスになる。これがEdit→Battleのシーン遷移をまたいだデータ受け渡しの実体。

## フィールド/プロパティ
- `Players : List<PlayerDataPositionPair>` — 配置済みプレイヤーキャラのマスターデータと配置スロットのペアのリスト。初期値は空リスト。
- `Enemies : List<EnemyDataPositionPair>` — 配置済みエネミーのマスターデータと配置スロットのペアのリスト。初期値は空リスト。
- `Mission : MissionDataAsset` — Edit画面で選択されたミッション。戦闘シーン側でクエスト名の表示に使う。初期値はnull。
- いずれも`private set`で、外部からの書き換えは`Set`/`SetMission`メソッド経由のみ許可する。

## メソッド
### Set(players, enemies)
- `Players`・`Enemies`をまとめて置き換える書き込み口。Edit画面側(`EditMenuManager`)がSubmit操作時に1回だけ呼ぶ。

### SetMission(mission)
- `Mission`を置き換える書き込み口。`Set`と同じくEdit画面のSubmit操作時に呼ばれる。
- 編成とミッションを1つのメソッドにまとめず別の窓口にしているのは、`Set`が多数のテストから呼ばれており、シグネチャ変更がそれらを一斉に壊すため。編成とミッションはどちらも同じタイミングで書き込まれるが、呼び出し口だけを分けている。

## 用途
Edit画面のSubmit時に書き込まれ、Battle画面側では[BattleMemberManager](BattleMemberManager.md)が`CharacterStatus`群の構築元として、[BattleIntro_ViewModel](BattleIntro_ViewModel.md)がクエスト名の取得元として読み出す。

## 協働クラス
- [RootLifeTimeScope](RootLifeTimeScope.md): このクラスをSingletonとしてDIコンテナに登録し、シーンをまたいだ生存を保証する。
- [BattleLifetimeScope](BattleLifetimeScope.md) / [BattleMemberManager](BattleMemberManager.md): Battle画面側でこのインスタンスを解決・参照し、`CharacterStatus`群の構築元データとして読み出す。`BattleLifetimeScope`はEdit画面を経由せず戦闘シーン単体でPlayした場合のデバッグ用に、Inspectorで指定した仮データ(ミッション含む)で埋める処理も持つ。
- [BattleIntro_ViewModel](BattleIntro_ViewModel.md): `Mission`からクエスト名を解決する読み出し元。
- Edit画面側の`EditMenuManager`: Submit時に`Set`と`SetMission`を呼び出す書き込み元。
