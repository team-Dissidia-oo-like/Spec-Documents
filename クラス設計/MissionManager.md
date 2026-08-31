---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/MissionManager.cs
---

# MissionManager

## 概要
- 現在のファイル内容は全てコメントアウトされており、クラス実体は存在しない(意図的に無効化された未使用コードであり、記述ミスではない)。ファイル冒頭のコメントの通り、「今回の多摩祭ではこのファイルは使わない。ただし、後々挑戦できるミッションのフィルタリングをこのクラスで行う予定」という将来用のプレースホルダーとして残されている。
- コメントアウトされたコード上の設計意図は、`MissionDatabase`の`IsLoadedMissions`を購読し、`Missions`(`ReadOnlyReactiveProperty<List<MissionDataAsset>>`)としてフィルタ済みミッション一覧を公開する、[EditMemberManager](EditMemberManager.md)などと同じ形のロード連動クラスになる想定だったと見られる。
- 現行のEditフローでは[EditMenuManager](EditMenuManager.md)が`MissionDatabase`を直接購読して`InitializeMissionSelect`を組んでおり、このクラスはDIにも登録されていない([EditLifetimeScope](EditLifetimeScope.md)参照)。挑戦可否のフィルタリングは未実装。
