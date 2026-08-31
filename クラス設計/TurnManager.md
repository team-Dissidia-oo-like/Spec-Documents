---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Turn/TurnManager.cs
---

# TurnManager

## 概要
- CTB(Charge Turn Battle)ターン進行の「現在の状態」を管理するクラス。[BattleMemberManager](BattleMemberManager.md)から全キャラクター一覧を、[TurnOrderCalculator](TurnOrderCalculator.md)からゲージ計算アルゴリズムを受け取り、両者を薄くラップする(`TurnManager.cs:5-20`)。
- 「行動キャラの確定」と「実際の行動実行(アビリティ選択・実行)」を明確に分離しており、このクラス自身はアビリティ選択や実行には一切関知しない。実行を担うのは[BattleLoop](BattleLoop.md)であり、[BattleLoop](BattleLoop.md)がこのクラスの`AdvanceTurn`/`EndTurn`を直接呼び出して駆動する(`TurnManager.cs:31-45`)。
- 依存の向きは一方向: `TurnManager`は[BattleLoop](BattleLoop.md)や[StatusEffectManager](StatusEffectManager.md)の存在を一切知らず、`TurnEnded`イベントや`UpcomingTurns`/`IsTurnDisplayReady`といったイベント・戻り値・公開プロパティのみを介して他システムと通信する。

## フィールド/プロパティ
- `DefaultPreviewCount : const int = 6` — `UpcomingTurns`のルックアヘッド件数(ターン順ストリップの表示件数)。
- `_characters : IReadOnlyList<CharacterStatus>` — コンストラクタで[BattleMemberManager](BattleMemberManager.md).`Characters`から受け取る全キャラクター参照。
- `_turnOrderCalculator : TurnOrderCalculator` — ゲージ計算の実処理を委譲する先。
- `_upcomingTurns : ReactiveProperty<IReadOnlyList<TurnNode>>` / `UpcomingTurns : ReadOnlyReactiveProperty<...>` — 直近`DefaultPreviewCount`件のターン順予測。ゲージを書き換えない`Simulate`の結果であり、コンストラクタ時点で初期値が入る(`TurnManager.cs:9-14`)。
- `_isTurnDisplayReady : ReactiveProperty<bool>` / `IsTurnDisplayReady : ReadOnlyReactiveProperty<bool>` — ターン順ストリップ(View側)のノード消化/シフト演出が完了しているかどうか(`TurnManager.cs:22-26`)。初期値`true`。
- `TurnEnded : event Action<CharacterStatus>` — 行動キャラ自身の手番が終了したタイミングで発火するイベント。バフ・デバフの持続ターン減算などが購読する想定([StatusEffectManager](StatusEffectManager.md)がこの用途の代表的な購読者、本バッチとは別バッチで実装)。

## メソッド

### AdvanceTurn()
- 現在のゲージ状態から1手進め、行動するキャラクターを確定するだけのメソッド(`TurnManager.cs:33-37`)。中身は[TurnOrderCalculator](TurnOrderCalculator.md).`Advance(_characters)`への委譲で、戻ってきた`TurnNode.Actor`をそのまま返す。
- 重要な設計判断として、ここでは`UpcomingTurns`の更新(=Viewのターンノード消化)を**行わない**。更新は`EndTurn`まで意図的に遅延される。

### EndTurn(actor)
- 行動キャラの手番終了を通知する(`TurnManager.cs:41-45`)。呼び出し元([BattleLoop](BattleLoop.md))は、そのキャラの行動(アビリティ選択・実行・モーション再生)が完全に終わったタイミングで呼ぶ想定。
- `TurnEnded`イベントを発火した後に`RefreshUpcomingTurns()`を呼び、`UpcomingTurns`を更新する。

  **設計判断の経緯(ticket No.100)**: この`RefreshUpcomingTurns`呼び出しは、かつては`AdvanceTurn`側で行っていた。しかし`UpcomingTurns`の更新は[Turn_ParentView](Turn_ParentView.md)側の「ターンストリップ先頭ノードが消化されて全体が1つ左へシフトする」演出のトリガーになっており、行動キャラが確定した瞬間(＝まだアビリティ選択中や実行前)にこれが発火すると、演出が行動の完了より早く始まってしまう。そのため`EndTurn`(行動完了後)まで意図的に移動された。

### RefreshUpcomingTurns() (private)
- `_turnOrderCalculator.Simulate(_characters, DefaultPreviewCount)`の結果を`_upcomingTurns.Value`に設定する(`TurnManager.cs:47-50`)。

### NotifyTurnDisplayReady(bool isReady)
- ターン順ストリップの演出開始/終了をViewから通知してもらうための入り口(`TurnManager.cs:52-56`)。これもticket No.100で`IsTurnDisplayReady`と共に追加された。
- [Turn_ParentView](Turn_ParentView.md)がシフト演出開始時に`false`、演出完了時に`true`を通知し、[BattleLoop](BattleLoop.md)は`WaitForTurnDisplayReadyAsync`でこれが`true`になるまで待機してから次のターンの処理(アビリティ選択の表示など)に進む。これにより、View側の演出が次ターンの処理によって割り込まれることを防いでいる。

## 協働クラス
- [BattleMemberManager](BattleMemberManager.md): 全キャラクター一覧の取得元(コンストラクタ引数)。
- [TurnOrderCalculator](TurnOrderCalculator.md): ゲージ計算アルゴリズムの実処理委譲先(コンストラクタ引数)。
- [BattleLoop](BattleLoop.md): `AdvanceTurn`/`EndTurn`/`IsTurnDisplayReady`を直接利用するメインループ。TurnManager側からは参照されない一方向の関係。
- [StatusEffectManager](StatusEffectManager.md): `TurnEnded`イベントの主な購読者(バフ・デバフの持続ターン減算)。
- [Turn_ViewModel](Turn_ViewModel.md) / [Turn_ParentView](Turn_ParentView.md): `UpcomingTurns`/`IsTurnDisplayReady`/`NotifyTurnDisplayReady`を介したView側の連携先。
