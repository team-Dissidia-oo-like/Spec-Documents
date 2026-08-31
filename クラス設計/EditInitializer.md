---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/EditInitializer.cs
---

# EditInitializer

## 概要
- VContainerの`RegisterEntryPoint`([EditLifetimeScope](EditLifetimeScope.md)参照)で登録される`IAsyncStartable`実装。Editシーン起動時のエントリポイントとして呼ばれる。
- 現在の`StartAsync`は中身が空で、[EditMemberManager](EditMemberManager.md)への参照を保持しているだけの空実装になっている(`EditInitializer.cs:14-16`)。

## 経緯(なぜ空実装なのか)
- 元々このクラスは`Submited`イベントを購読し、Edit→Battleへのシーン遷移処理を自ら行っていた(ticket-78)。しかしレビューで「シーン遷移処理はSubmit確定処理と同じ場所、つまり[EditMenuManager](EditMenuManager.md)に置くべき」との指摘を受け、commit `2ffd0ca`(「レビュー指摘を受けBattleSceneへの遷移処理をEditMenuManagerに移す(#78)」)でロジックが[EditMenuManager](EditMenuManager.md)へ移設された。当時使われなくなった`Submited`購読経路は削除され、このクラスは元の空スタブに戻された。
- 現行のEdit画面初期化は、このクラスが能動的に何かを行うのではなく、各Modelクラスのコンストラクタが自律的にDBのロード完了通知を購読して自己初期化する形(例: [EditMenuManager](EditMenuManager.md)が`MissionDatabase.IsLoadedMissions`を購読して`InitializeMissionSelect`を呼ぶなど)で行われている。

## 主なフィールド
- `_editMemberManager`([EditMemberManager](EditMemberManager.md)) — コンストラクタで注入されるが、`StartAsync`内では使われていない。
