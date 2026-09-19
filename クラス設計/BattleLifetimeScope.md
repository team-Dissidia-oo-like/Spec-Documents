---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/BattleLifetimeScope.cs
---

# BattleLifetimeScope

## 概要
- Battle画面用のVContainer DIコンテナ。Model層・ViewModel層・View層(インスペクターで配置済みのコンポーネント)・エントリーポイントをまとめて登録する、Battleシーンの構成ルート。
- `[Header]`コメントにある通り、Edit画面のSubmitを経由せず単体シーン再生でBattle画面の動作確認を行うためのデバッグ用フォールバック([BattleSetupData](BattleSetupData.md)が空のときのみ、インスペクターで指定した`_debugPlayers`/`_debugEnemies`で埋める)を持つ。

## Configureで行っていること(`BattleLifetimeScope.cs:13-54`)
- 登録順が実行順を兼ねる点に注意が必要な構成になっている。`RegisterBuildCallback`は登録順に実行される単一のコールバックチェーンであり、`SeedDebugBattleSetupDataIfEmpty`を**一番先頭**で登録することで、[TurnManager](TurnManager.md)構築(`RegisterEntryPoint`より先に走るコンストラクタ)より前にデバッグ用データが投入されることを保証している(`BattleLifetimeScope.cs:15-18`のコメント参照)。この順序を後ろにずらすと、キャラクターが空のまま[TurnManager](TurnManager.md)が構築されて例外になる。
- Models: [BattleMemberManager](BattleMemberManager.md)・[TurnOrderCalculator](TurnOrderCalculator.md)・[TurnManager](TurnManager.md)・[StatusEffectManager](StatusEffectManager.md)・[SpecialParameterManager](SpecialParameterManager.md)・`BattleInput`・`BattleMenuManager`・`BattleCursorSystem`・[BattleLoop](BattleLoop.md)・`BattleIntroState`・`AbilityMotionState`・[HpStopperManager](HpStopperManager.md)・[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)をいずれも`Lifetime.Singleton`で登録。
- ViewModels: [Turn_ViewModel](Turn_ViewModel.md)・`BattleMenu_ViewModel`・`AllyStatus_ViewModel`・`EnemyStatus_ViewModel`・`BattleIntro_ViewModel`を`Lifetime.Singleton`で登録。
- Views: [Turn_ParentView](Turn_ParentView.md)ほか、`BattleMenu_ParentView`・`AllyStatus_ParentView`・`EnemyStatus_ParentView`・`FieldCharacter_ParentView`をシーン上に配置済みのコンポーネントとして`RegisterComponentInHierarchy`で登録。
- 最後に[BattleInitializer](BattleInitializer.md)を`RegisterEntryPoint`し、コンテナ構築完了後に起動処理(`IAsyncStartable.StartAsync`)を実行させる。
- `RegisterEntryPoint`の後に、他クラスから依存注入されないModelを`RegisterBuildCallback(resolver => resolver.Resolve<T>())`で明示的に解決し、構築を強制する。`Lifetime.Singleton`登録は遅延解決であり、誰の依存関係にも登場しないクラスは`Register`しただけではコンストラクタが一度も呼ばれず、そこで張るはずの購読が動かないため。対象は`BattlePauseCursorSystem`・[BattleResultManager](BattleResultManager.md)。
- [HpStopperManager](HpStopperManager.md)もコンストラクタで[AbilityMotionState](AbilityMotionState.md)を購読するModelだが、[BattleLoop](BattleLoop.md)へ依存注入されて`CommitPendingReleases()`を呼ばれるため、遅延解決でも確実に構築される。上記の構築強制は不要。

## SeedDebugBattleSetupDataIfEmpty
- `IObjectResolver`から[BattleSetupData](BattleSetupData.md)を解決し、`Players`/`Enemies`が両方とも空(=Edit画面のSubmitを経由していない)場合のみ、インスペクターの`_debugPlayers`/`_debugEnemies`から`PlayerDataPositionPair`/`EnemyDataPositionPair`を作って`Set`する(`BattleLifetimeScope.cs:58-67`)。通常のEdit→Submitフローでは既に[BattleSetupData](BattleSetupData.md)が埋まっているため何もしない。

## 協働クラス
- [BattleSetupData](BattleSetupData.md): デバッグシード対象。Edit画面から引き継がれる、あるいはこのスコープがフォールバックで埋める編成データ。
- [BattleInitializer](BattleInitializer.md): このスコープが起動するエントリーポイント。
- [HpStopperManager](HpStopperManager.md) / [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md): HPストッパーの解除判定と解除通知演出を担うModel。前者は[BattleLoop](BattleLoop.md)へ、後者は両者と[FieldCharacter_ParentView](FieldCharacter_ParentView.md)へ注入される。
