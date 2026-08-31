---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Rules/BattleLoop.cs
---

# BattleLoop

## 概要
- [TurnManager](TurnManager.md)を実際に周回させ、いずれかの陣営が全滅するまでターンを進行させる戦闘全体のメインループ(`BattleLoop.cs:14-16`のクラスコメント)。`RunAsync`が唯一のpublicエントリーポイントで、`BattleResult`(`PlayerVictory`/`EnemyVictory`、このファイル内で定義されるenum、`BattleLoop.cs:8-12`)が確定するまで内部でawaitし続ける。
- [TurnManager](TurnManager.md)が「行動キャラの確定」までしか行わないのに対し、`BattleLoop`は実際の「行動実行」(プレイヤーのアビリティ選択待ち・敵AIの行動決定・[AbilityExecutor](AbilityExecutor.md)の実行)を担う層。プレイヤーの手番では`BattleMenuManager`(本バッチのスコープ外)にアビリティ選択を開始させて選択完了を待ち、[AbilityExecutor](AbilityExecutor.md)を実行する。敵の手番は最小限のAI(常に先頭のアビリティを、対象未指定=[AbilityExecutor](AbilityExecutor.md)側のフォールバックで相手0番目に対して実行する)。
- 手番ごとに複数のView側演出完了通知を`UniTaskCompletionSource`でラップして待機する「演出待ちの直列化」を担う。戦闘開始演出・ターンストリップ演出・アビリティメニュー退場演出・アビリティモーション再生完了の4種の待機ヘルパーがあり、いずれも同じパターン(対象のReactive値/イベントを`Subscribe`し、条件成立で`TrySetResult`、キャンセル時は`TrySetCanceled`)で実装されている。

## コンストラクタで受け取る依存
`BattleLoop.cs:19-37`。いずれも[BattleLifetimeScope](BattleLifetimeScope.md)からSingletonとして注入される。
- [TurnManager](TurnManager.md) — ターン進行の駆動先。
- [BattleMemberManager](BattleMemberManager.md) — `_characters`(全キャラクター一覧、勝敗判定にも使う)の取得元。
- `BattleMenuManager`(本バッチのスコープ外) — プレイヤーのアビリティ選択UIの起動・選択結果通知元。
- [StatusEffectManager](StatusEffectManager.md) / [SpecialParameterManager](SpecialParameterManager.md) — [AbilityExecutor](AbilityExecutor.md).`Execute`にそのまま渡す実行時コンテキスト。
- [TurnOrderCalculator](TurnOrderCalculator.md) — [AbilityExecutor](AbilityExecutor.md).`Execute`に渡す(ターン遅延効果=`Delay`の実行のため)。
- `BattleIntroState` / `AbilityMotionState`(いずれも本バッチのスコープ外) — 戦闘開始演出・アビリティモーション再生完了の待機対象。

## メソッド

### RunAsync(cancellation)
- 唯一のpublicエントリーポイント(`BattleLoop.cs:48-75`)。処理の流れ:
  1. `WaitForIntroFinishedAsync`で戦闘開始演出(`BattleIntroState.IsFinished`)完了を待つ。
  2. `while(true)`ループ: `TryGetResult`で勝敗が決まっていれば`BattleResult`を返して終了。
  3. [TurnManager](TurnManager.md).`AdvanceTurn()`で行動キャラを確定。
  4. `WaitForTurnDisplayReadyAsync`でターンストリップ演出の完了を待つ(次のターンのUIが前の演出に割り込まないようにするため — 設計意図は[TurnManager](TurnManager.md)の`EndTurn`/`NotifyTurnDisplayReady`側を参照)。
  5. `actor.Team`がプレイヤーかどうかで`ExecutePlayerTurnAsync`/`ExecuteEnemyTurnAsync`を実行。
  6. [TurnManager](TurnManager.md).`EndTurn(actor)`を呼び、行動完了を通知(ここで`TurnEnded`イベント発火・ターンストリップ更新が起きる)。
  7. `UniTask.Yield`で1フレーム譲ってループを継続。

### ExecutePlayerTurnAsync(actor, cancellation)
- `BattleLoop.cs:77-92`。`_battleMenuManager.StartSelection(actor, _characters)`でアビリティ選択UIを開始し、`WaitForSelectionAsync`で選択確定を待つ。
- 選択されたアビリティの`Target`が`AbilityTarget.SingleAlly`の場合のみ`selection.AllyTarget`を、それ以外(`Single`/`All`/`AllAlly`)は常設の`selection.EnemyTarget`を対象として使う(`BattleLoop.cs:82-85`)。
- `WaitForAbilityMenuHiddenAsync`でアビリティアイコンの退場演出完了を待ってから、[AbilityExecutor](AbilityExecutor.md).`Execute`を呼び出し、`WaitForMotionFinishedAsync`でモーション再生完了を待つ。

### ExecuteEnemyTurnAsync(actor, cancellation)
- `BattleLoop.cs:96-105`。最小限のAI: `WaitForAbilityMenuHiddenAsync`を待った後、`actor.Abilities`が空なら何もせず終了。そうでなければ`actor.Abilities[0]`(先頭のアビリティ)を、対象を指定せずに[AbilityExecutor](AbilityExecutor.md).`Execute`する(対象解決は[AbilityExecutor](AbilityExecutor.md)側のフォールバックである「相手0番目」に委ねる)。プレイヤー側と同様`WaitForMotionFinishedAsync`で完了を待つ。

### 演出待ちヘルパー群(いずれも`UniTaskCompletionSource`ベース、`BattleLoop.cs:108-213`)
- `WaitForMotionFinishedAsync` — `AbilityMotionState.OnMotionFinished`の次の1回の発火を待つ。
- `WaitForIntroFinishedAsync` — `BattleIntroState.IsFinished`が`true`になるまで待つ。
- `WaitForTurnDisplayReadyAsync` — [TurnManager](TurnManager.md).`IsTurnDisplayReady`が`true`になるまで待つ。
- `WaitForAbilityMenuHiddenAsync` — `BattleMenuManager.IsAbilityMenuHidden`が`true`になるまで待つ。
- `WaitForSelectionAsync` — `BattleMenuManager.OnSelectionConfirmed`の次の1回の発火(`BattleAbilitySelection`)を待つ。
- いずれも`cancellation.Register`でキャンセル時に購読を破棄し`TrySetCanceled`するパターンで統一されている。

### TryGetResult(out result)
- `BattleLoop.cs:215-229`。`_characters`を`Team`でフィルタし、敵陣営が全員`!IsAlive`なら`PlayerVictory`、プレイヤー陣営が全員`!IsAlive`なら`EnemyVictory`を返す。どちらでもなければ`false`。

## 協働クラス
- [TurnManager](TurnManager.md): ターン進行の駆動先(`AdvanceTurn`/`EndTurn`/`IsTurnDisplayReady`)。
- [BattleMemberManager](BattleMemberManager.md): 全キャラクター取得元。
- [AbilityExecutor](AbilityExecutor.md): 実際のアビリティ実行処理の委譲先。
- [StatusEffectManager](StatusEffectManager.md) / [SpecialParameterManager](SpecialParameterManager.md) / [TurnOrderCalculator](TurnOrderCalculator.md): [AbilityExecutor](AbilityExecutor.md)実行時に渡す実行時コンテキスト。
- [BattleInitializer](BattleInitializer.md): `RunAsync`を起動する呼び出し元。
