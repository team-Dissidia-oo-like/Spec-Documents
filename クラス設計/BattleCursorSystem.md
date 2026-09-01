---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/BattleCursorSystem.cs
---

# BattleCursorSystem

## 概要
[BattleInput](BattleInput.md)の入力イベント(Move/Fire/Cancel)を購読し、State A(アビリティ+敵ターゲット選択中)とState B(味方ターゲット選択中)のカーソル移動・確定操作に変換するクラス。`BattleMenuFocus`(`Ability`/`EnemyTarget`の2値enum、同一ファイル内定義)で、State A中にどちらのリストを操作しているかを表す。

アビリティカーソル・敵ターゲットカーソル・味方ターゲットカーソルの3つのインデックスを`ReactiveProperty`として保持し、[BattleMenuManager](BattleMenuManager.md)が公開する各選択肢リストの件数変化に応じて範囲をClampする。

Left/Right入力でFocus(Ability/EnemyTarget)を切り替え、Fire入力時は`BattleMenuManager.Confirm`/`ConfirmAlly`へ現在のカーソル位置を渡す。Cancel入力は`BattleMenuManager.CancelAllySelect`へそのまま委譲する。入力([BattleInput](BattleInput.md))とメニュー状態([BattleMenuManager](BattleMenuManager.md))を仲介する、ViewModelに近い層を担う。

## フィールド/プロパティ
- `_battleMenuManager : BattleMenuManager` — コンストラクタで受け取る協働クラス。
- `_focus : ReactiveProperty<BattleMenuFocus>`(公開名`Focus`) — State A中、Ability/EnemyTargetのどちらを操作中か。
- `_abilityCursorIndex` / `_enemyTargetCursorIndex` / `_allyTargetCursorIndex : ReactiveProperty<int>`(公開名`AbilityCursorIndex`/`EnemyTargetCursorIndex`/`AllyTargetCursorIndex`) — 各リストのカーソル位置。
- `_abilityMaxIndex` / `_enemyTargetMaxIndex` / `_allyTargetMaxIndex : int`(初期値-1) — 各リストの末尾インデックス。対応する[BattleMenuManager](BattleMenuManager.md)側リストの変化購読で更新される。

## 各メソッドの解説

### コンストラクタ
- `battleMenuManager.AbilitySelectElements`/`EnemyTargetSelectElements`/`AllyTargetSelectElements`をそれぞれ購読し、件数変化のたび対応する`MaxIndex`を更新してカーソルを0に戻す。
- `battleMenuManager.IsSelectingAlly`を購読し、State Bから戻った(`false`になった)際にFocusを毎回`Ability`から始めるようリセットする。
- `battleInput.MoveValue`/`OnFireEvent`/`OnCancelEvent`を購読し、それぞれ`OnMove`/`OnFire`/`battleMenuManager.CancelAllySelect`へ委譲する。

### OnMove
- [BattleInput](BattleInput.md).`MoveValue`の変化を受けて呼ばれるprivateなハンドラ。
- State B(味方選択中)ならUp/Downのみで味方ターゲットカーソルを動かす。
- State AならLeft/RightでFocusを切り替え、Up/DownでFocus中のリスト(アビリティ or 敵ターゲット)のカーソルをClampで動かす。
- コンストラクタで`battleInput.MoveValue.Subscribe(OnMove)`として登録され、`BattleInput`の`MoveValue`が変化するたびに呼ばれる。
- 引数
  - moveVector: Vector.Up/Down/Left/Rightそれぞれの押下状態を持つDictionary(`BattleInput.MoveValue`の現在値)。

### OnFire
- [BattleInput](BattleInput.md).`OnFireEvent`を受けて呼ばれるprivateなハンドラ。State B中なら`BattleMenuManager.ConfirmAlly`に味方ターゲットカーソル位置を、State A中なら`BattleMenuManager.Confirm`にアビリティ/敵ターゲットカーソル位置を渡す。
- コンストラクタで`battleInput.OnFireEvent.Subscribe(_ => OnFire())`として登録され、Fireボタン入力のたびに呼ばれる。
- 引数
  - なし

### Clamp
- 現在のカーソル位置に`delta`(-1/0/1)を加算し、0〜`maxIndex`の範囲に収めるstaticなprivateヘルパー。`maxIndex`が負(リストが空)の場合は加算せず現在値をそのまま返す。
- `OnMove`内で、アビリティ/敵ターゲット/味方ターゲットいずれかのカーソルインデックスを更新する際に呼ばれる。
- 引数
  - current: 更新前のカーソルインデックス。
  - delta: 1入力あたりの移動量(Up入力で-1、Down入力で1、それ以外で0)。
  - maxIndex: 対象リストの末尾インデックス(要素数-1)。リストが空の場合は-1。

## 協働クラス
- [BattleInput](BattleInput.md) — 入力イベント(移動/確定/キャンセル)の供給元。
- [BattleMenuManager](BattleMenuManager.md) — カーソル位置の反映先(`Confirm`/`ConfirmAlly`/`CancelAllySelect`)であり、各選択肢リストの供給元。
