---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/BattleCursorSystem.cs
---

# BattleCursorSystem

## 概要
[BattleInput](BattleInput.md)の入力イベント(Move/Fire/Cancel)を購読し、State A(アビリティ+敵ターゲット選択中)とState B(味方ターゲット選択中)のカーソル移動・確定操作に変換するクラス。State A中のUp/Downは常にアビリティカーソル(`AbilityCursorIndex`)のみを動かす。敵ターゲットカーソル(`EnemyTargetCursorIndex`)はQ/Eショートカット専用で、Up/Downからは操作できない。

アビリティカーソル・敵ターゲットカーソル・味方ターゲットカーソルの3つのインデックスを`ReactiveProperty`として保持し、[BattleMenuManager](BattleMenuManager.md)が公開する各選択肢リストの件数変化に応じて範囲をClampする。

Fire入力時は`BattleMenuManager.Confirm`/`ConfirmAlly`へ現在のカーソル位置を渡す。Cancel入力は`BattleMenuManager.CancelAllySelect`へそのまま委譲する。入力([BattleInput](BattleInput.md))とメニュー状態([BattleMenuManager](BattleMenuManager.md))を仲介する、ViewModelに近い層を担う。

No.127で、Q/Eキーで敵ターゲットカーソルを直接動かせるショートカット([BattleInput](BattleInput.md).`OnEnemyTargetShortcutEvent`)を追加した。Left/Right・Up/Downとは独立した追加入力として実装している。当初はState A中(`IsSelectingAlly`がfalse)に限定していたが、「ユーザーが入力可能な間はターゲットカーソルの表示・移動を常に有効にする」という方針に合わせ、No.132でState B中も含めこの制限を撤廃した。

No.131で、Left/Right入力でState A中の操作対象(Ability/EnemyTarget)を切り替える`BattleMenuFocus`(2値enum、同一ファイル内定義)機構を廃止した。#124(敵ターゲットカーソルのQ/Eキー移動)の設計レビュー中の雑談で、ユーザーの本来の想定(Up/Downは常にアビリティ選択専用、Left/Rightは将来の別機能〔選択中アビリティの説明文表示〕用に予約、Q/Eは敵ターゲットカーソル専用)とFocus切替え式だった実装が食い違っていることが判明したため。Left/Right入力のハンドラ自体は削除せず残すが、現時点では何もしない(将来のアビリティ説明文表示機能を割り当てる想定の予約)。

## フィールド/プロパティ
- `_battleMenuManager : BattleMenuManager` — コンストラクタで受け取る協働クラス。
- `_abilityCursorIndex` / `_enemyTargetCursorIndex` / `_allyTargetCursorIndex : ReactiveProperty<int>`(公開名`AbilityCursorIndex`/`EnemyTargetCursorIndex`/`AllyTargetCursorIndex`) — 各リストのカーソル位置。
- `_abilityMaxIndex` / `_enemyTargetMaxIndex` / `_allyTargetMaxIndex : int`(初期値-1) — 各リストの末尾インデックス。対応する[BattleMenuManager](BattleMenuManager.md)側リストの変化購読で更新される。

## 各メソッドの解説

### コンストラクタ
- `battleMenuManager.AbilitySelectElements`/`EnemyTargetSelectElements`/`AllyTargetSelectElements`をそれぞれ購読し、件数変化のたび対応する`MaxIndex`を更新してカーソルを0に戻す。
- `battleInput.MoveValue`/`OnFireEvent`/`OnCancelEvent`/`OnEnemyTargetShortcutEvent`を購読し、それぞれ`OnMove`/`OnFire`/`battleMenuManager.CancelAllySelect`/`OnEnemyTargetShortcut`へ委譲する(`OnEnemyTargetShortcutEvent`の購読はNo.127で追加)。No.131以前は`battleMenuManager.IsSelectingAlly`も購読しState Bから戻った際にFocusをリセットしていたが、Focus自体の廃止に伴いこの購読も削除した。

### OnMove
- [BattleInput](BattleInput.md).`MoveValue`の変化を受けて呼ばれるprivateなハンドラ。
- State B(味方選択中)ならUp/Downのみで味方ターゲットカーソルを動かす。
- State AならUp/Downで常にアビリティカーソルをClampで動かす(No.131でFocus機構を廃止し単純化)。Left/Right入力は現時点では何もしない(将来のアビリティ説明文表示機能向けに予約)。
- コンストラクタで`battleInput.MoveValue.Subscribe(OnMove)`として登録され、`BattleInput`の`MoveValue`が変化するたびに呼ばれる。
- 引数
  - moveVector: Vector.Up/Down/Left/Rightそれぞれの押下状態を持つDictionary(`BattleInput.MoveValue`の現在値)。Left/Rightは現状参照しない。

### OnFire
- [BattleInput](BattleInput.md).`OnFireEvent`を受けて呼ばれるprivateなハンドラ。State B中なら`BattleMenuManager.ConfirmAlly`に味方ターゲットカーソル位置を、State A中なら`BattleMenuManager.Confirm`にアビリティ/敵ターゲットカーソル位置を渡す。
- コンストラクタで`battleInput.OnFireEvent.Subscribe(_ => OnFire())`として登録され、Fireボタン入力のたびに呼ばれる。
- 引数
  - なし

### OnEnemyTargetShortcut(No.127で追加、No.132でState B制限を撤廃)
- [BattleInput](BattleInput.md).`OnEnemyTargetShortcutEvent`を受けて呼ばれるprivateなハンドラ。State A/Bいずれの状態でも、`IsSelectingAlly`の値に関係なく`_enemyTargetCursorIndex`を`Clamp`で移動する(No.127時点ではState B中〔`IsSelectingAlly`がtrue〕は何もしない実装だったが、No.132でこの制限を撤廃した)。
- コンストラクタで`battleInput.OnEnemyTargetShortcutEvent.Subscribe(OnEnemyTargetShortcut)`として登録され、Q/Eキー入力のたびに呼ばれる。
- 引数
  - delta: `-1`(Qキー)または`+1`(Eキー)。

### Clamp
- 現在のカーソル位置に`delta`(-1/0/1)を加算し、0〜`maxIndex`の範囲に収めるstaticなprivateヘルパー。`maxIndex`が負(リストが空)の場合は加算せず現在値をそのまま返す。
- `OnMove`内で、アビリティ/敵ターゲット/味方ターゲットいずれかのカーソルインデックスを更新する際に呼ばれる。`OnEnemyTargetShortcut`(No.127で追加)からも、敵ターゲットカーソルの更新に使われる。
- 引数
  - current: 更新前のカーソルインデックス。
  - delta: 1入力あたりの移動量(Up入力で-1、Down入力で1、それ以外で0)。
  - maxIndex: 対象リストの末尾インデックス(要素数-1)。リストが空の場合は-1。

## 協働クラス
- [BattleInput](BattleInput.md) — 入力イベント(移動/確定/キャンセル)の供給元。
- [BattleMenuManager](BattleMenuManager.md) — カーソル位置の反映先(`Confirm`/`ConfirmAlly`/`CancelAllySelect`)であり、各選択肢リストの供給元。
