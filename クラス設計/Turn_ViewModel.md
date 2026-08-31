---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/Turn_ViewModel.cs
---

# Turn_ViewModel

## 概要
- [TurnManager](TurnManager.md)の値をView層(`Turn_ParentView`等)へそのまま中継する薄いViewModel(`Turn_ViewModel.cs:5-22`のクラスコメントに明記)。独自のロジックは持たず、Model層とView層の依存方向を整理する役割に徹している。

## フィールド/プロパティ
- `_turnManager : TurnManager` — 中継元のModel。
- `UpcomingTurns : ReadOnlyReactiveProperty<IReadOnlyList<TurnNode>>` — コンストラクタで[TurnManager](TurnManager.md).`UpcomingTurns`をそのまま代入して公開する。

## メソッド
### NotifyTurnDisplayReady(bool isReady)
- Viewから受け取ったターン順ストリップの演出開始/終了通知を、そのまま[TurnManager](TurnManager.md).`NotifyTurnDisplayReady`へ中継する。

## 協働クラス
- [TurnManager](TurnManager.md): 唯一の依存先・値の中継元。
- [Turn_ParentView](Turn_ParentView.md): `UpcomingTurns`を購読し、`NotifyTurnDisplayReady`を呼び出すView側の利用者。
