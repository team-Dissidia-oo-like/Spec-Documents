---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Member/CharacterTeam.cs
---

# CharacterTeam

## 概要
キャラクターの所属陣営(プレイヤー側/敵側)を表すenum。値は`Player`と`Enemy`の2種類のみで、メソッドは持たない。

[CharacterStatus](CharacterStatus.md).`Team`として各キャラクターが保持し、`BattleLoop`が手番の陣営分岐に、[BattleMemberManager](BattleMemberManager.md)がキャラクター生成時の陣営割り当てに、`AllyStatus_ViewModel`/`EnemyStatus_ViewModel`が表示対象の絞り込みに、それぞれこの値を参照する。

## 用途
- [CharacterStatus](CharacterStatus.md).`Team`の型として、戦闘中の全キャラクターが所属陣営を保持するのに使われる。
- [BattleLoop](BattleLoop.md)の勝敗判定・手番の陣営分岐、[BattleMemberManager](BattleMemberManager.md).`BuildCharacters`での陣営割り当て、[AllyStatus_ViewModel](AllyStatus_ViewModel.md)/[EnemyStatus_ViewModel](EnemyStatus_ViewModel.md)の表示対象絞り込みに使われる。

## 協働クラス
- [CharacterStatus](CharacterStatus.md) — `Team`プロパティの型。
- [BattleLoop](BattleLoop.md) — 手番の陣営分岐・勝敗判定に利用。
- [BattleMemberManager](BattleMemberManager.md) — キャラクター生成時の陣営割り当てに利用。
- [AllyStatus_ViewModel](AllyStatus_ViewModel.md) / [EnemyStatus_ViewModel](EnemyStatus_ViewModel.md) — 表示対象の絞り込みに利用。
