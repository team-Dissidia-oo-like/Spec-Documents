---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/BattleInitializer.cs
---

# BattleInitializer

## 概要
- Battle画面の起動処理を担う`IAsyncStartable`エントリーポイント。[BattleLifetimeScope](BattleLifetimeScope.md)のコンテナ構築完了後にVContainerが`StartAsync`を呼び出す(`BattleInitializer.cs:5-28`)。
- 現状の実装は非常に薄く、[BattleLoop](BattleLoop.md)の起動トリガーに徹している。`StartAsync`の本体は`await _battleLoop.RunAsync(cancellation);`の1行のみで、戦闘全体のメインループをそのまま起動し、その完了(勝敗確定)まで待機する(`BattleInitializer.cs:24-27`)。

> 補足(旧設計との差分): チケットNo.94より前は[BattleMemberManager](BattleMemberManager.md)/[TurnManager](TurnManager.md)/[Turn_ViewModel](Turn_ViewModel.md)のみを受け取り`StartAsync`の中身が空の状態だったが、現在は[BattleLoop](BattleLoop.md)への配線が追加され、戦闘ループの起動役として機能している。

## フィールド
- `_battleMemberManager : BattleMemberManager`
- `_turnManager : TurnManager`
- `_turnViewModel : Turn_ViewModel`
- `_battleLoop : BattleLoop`

`_battleMemberManager`・`_turnManager`・`_turnViewModel`はコンストラクタで受け取ってフィールドに保持しているが、`StartAsync`内では直接使われていない。これらはDIコンテナ側で該当クラスのインスタンス生成(コンストラクタ実行)を強制するための依存注入であり、[TurnManager](TurnManager.md)や[Turn_ViewModel](Turn_ViewModel.md)がこの時点までに構築済みであることを保証する役割を兼ねていると考えられる。

## メソッド
### StartAsync(cancellation)
- `IAsyncStartable`の実装。[BattleLoop](BattleLoop.md).`RunAsync(cancellation)`をawaitするだけ。

## 協働クラス
- [BattleLoop](BattleLoop.md): このクラスが起動する戦闘メインループ。
- [BattleMemberManager](BattleMemberManager.md) / [TurnManager](TurnManager.md) / [Turn_ViewModel](Turn_ViewModel.md): コンストラクタで受け取るが、現状`StartAsync`内では未使用。
