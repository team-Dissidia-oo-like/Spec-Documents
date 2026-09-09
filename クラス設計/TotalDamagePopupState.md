---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Ability/TotalDamagePopupState.cs
---

# TotalDamagePopupState

## 概要
- 終了時合計ダメージポップアップ(`DamagePopup_View`、`DamagePopupTotal.prefab`)が現在画面に表示中かどうかを保持するだけの小さなModel。全体攻撃時は対象ごとに複数件同時生成されうるため、表示中の件数(`_visibleCount`)で管理し、1件以上表示中なら`IsVisible`をtrueにする。
- [DamagePopup_ParentView](DamagePopup_ParentView.md)が合計ポップアップの生成・消滅のたびに`NotifySpawned`/`NotifyDisappeared`を呼んで更新し、[Turn_ParentView](Turn_ParentView.md)がこれを購読して、ターンアイコンの退場アニメーション開始を合計ポップアップの表示中は待つ([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)。詳細は[ターン進行システム(CTBゲージ式)](../機能/ターン進行システム(CTBゲージ式).md)「終了時合計ダメージポップアップ待ち」節参照。

## フィールド/プロパティ
- `_visibleCount : int` — 現在表示中の合計ポップアップの件数
- `IsVisible : ReadOnlyReactiveProperty<bool>` — 1件以上表示中かどうか(初期値false)

## 各メソッドの解説

### NotifySpawned
- `_visibleCount`を1増やし、`IsVisible`をtrueにする。
- [DamagePopup_ParentView](DamagePopup_ParentView.md).OnMotionFinishedが合計ポップアップを1件生成するたびに呼ぶ。

### NotifyDisappeared
- `_visibleCount`を1減らし、0以下になったら0にクランプして`IsVisible`をfalseにする。
- 生成した合計ポップアップ([DamagePopup_View](DamagePopup_View.md).Setupに渡す`onDisappeared`コールバック)が自壊する直前に呼ばれる。

## 用途
[Turn_ParentView](Turn_ParentView.md).ShiftNodesが、退場アニメーション(拡大+フェードアウト)を開始する前に`IsVisible`を確認し、trueの間は購読でfalseになるのを待つ。合計ポップアップが表示されていない(単発ヒットの)場合は即座に開始する。

## 協働クラス
- [DamagePopup_ParentView](DamagePopup_ParentView.md) — 合計ポップアップの生成/消滅に合わせてNotifySpawned/NotifyDisappearedを呼ぶ
- [DamagePopup_View](DamagePopup_View.md) — 自壊直前のonDisappearedコールバックがNotifyDisappearedの呼び出し元になる
- [Turn_ParentView](Turn_ParentView.md) — IsVisibleを購読し、退場アニメーションの開始タイミングを制御する
