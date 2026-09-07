---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/BattleInitializer.cs
---

# BattleInitializer

## 概要
- Battle画面の起動処理を担う`IAsyncStartable`エントリーポイント。[BattleLifetimeScope](BattleLifetimeScope.md)のコンテナ構築完了後にVContainerが`StartAsync`を呼び出す(`BattleInitializer.cs:5-28`)。
- [BattleLoop](BattleLoop.md)の起動トリガーに徹している。`StartAsync`は`_battleLoop.RunAsync(cancellation)`の戻り値(`BattleResult`)を[BattleResultState](BattleResultState.md).`Notify`にそのまま渡すだけの2行で構成される。

> 補足(旧設計との差分): チケットNo.94より前は[BattleMemberManager](BattleMemberManager.md)/[TurnManager](TurnManager.md)/[Turn_ViewModel](Turn_ViewModel.md)のみを受け取り`StartAsync`の中身が空の状態だったが、その後[BattleLoop](BattleLoop.md)への配線が追加され戦闘ループの起動役となり、[#147](https://app.notion.com/p/3d45414bc8b7819da3deda5f101c0028)で`RunAsync`の戻り値を[BattleResultState](BattleResultState.md)へ通知する配線が追加された(詳細は[戦闘終了演出(勝利・敗北)](../機能/戦闘終了演出(勝利・敗北).md)参照)。

## フィールド
- `_battleMemberManager : BattleMemberManager`
- `_turnManager : TurnManager`
- `_turnViewModel : Turn_ViewModel`
- `_battleLoop : BattleLoop`
- `_battleResultState : BattleResultState`

`_battleMemberManager`・`_turnManager`・`_turnViewModel`はコンストラクタで受け取ってフィールドに保持しているが、`StartAsync`内では直接使われていない。これらはDIコンテナ側で該当クラスのインスタンス生成(コンストラクタ実行)を強制するための依存注入であり、[TurnManager](TurnManager.md)や[Turn_ViewModel](Turn_ViewModel.md)がこの時点までに構築済みであることを保証する役割を兼ねていると考えられる。

## メソッド
### StartAsync(cancellation)
- `IAsyncStartable`の実装。[BattleLoop](BattleLoop.md).`RunAsync(cancellation)`をawaitし、返ってきた`BattleResult`を[BattleResultState](BattleResultState.md).`Notify(result)`に渡す。

## 協働クラス
- [BattleLoop](BattleLoop.md): このクラスが起動する戦闘メインループ。戻り値の`BattleResult`を受け取る。
- [BattleResultState](BattleResultState.md): `BattleLoop`の戻り値を`Notify`する先。
- [BattleMemberManager](BattleMemberManager.md) / [TurnManager](TurnManager.md) / [Turn_ViewModel](Turn_ViewModel.md): コンストラクタで受け取るが、現状`StartAsync`内では未使用。
