---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Menu/BattleMenuManager.cs
---

# BattleMenuManager

## 概要
手番キャラのアビリティ選択・対象選択の状態を管理する中枢クラス。

「単体の敵ターゲット」はアビリティの種類によらず常に必要(将来の「敵を吹き飛ばす」等の追加効果向け)なため、アビリティ選択と敵ターゲット選択は同一画面上の2つのカーソル([BattleCursorSystem](BattleCursorSystem.md))で同時に行う(State A)。ただし`AbilityTarget.SingleAlly`だけは「どの味方を対象にするか」の選択が別途必要なため、State AでFire(確定)した後、SingleAllyの場合のみ味方選択(State B)に遷移する1段階だけの画面遷移を持つ。

同一ファイル内に、選択確定結果を運ぶ[BattleAbilitySelection](BattleAbilitySelection.md)構造体を定義している。

## フィールド/プロパティ
- `_actor : CharacterStatus` / `_characters : IReadOnlyList<CharacterStatus>` — `StartSelection`で受け取る手番キャラと戦闘参加キャラ全体。
- `_pendingAbility : AbilityDataAsset` / `_pendingEnemyTarget : CharacterStatus` — State A確定後、SingleAllyの味方選択待ちの間だけ保持する一時変数。
- `_abilitySelectElements : ReactiveProperty<List<AbilitySelectElement>>`(公開名`AbilitySelectElements`) — アビリティ選択肢一覧。
- `_enemyTargetSelectElements` / `_allyTargetSelectElements : ReactiveProperty<List<TargetSelectElement>>`(公開名`EnemyTargetSelectElements`/`AllyTargetSelectElements`) — 敵/味方ターゲット選択肢一覧。
- `_isSelectingAlly : ReactiveProperty<bool>`(公開名`IsSelectingAlly`) — `true`ならState B(味方選択中)、`false`の間はState A(アビリティ+敵ターゲット選択中)。
- `_onSelectionConfirmed : Subject<BattleAbilitySelection>`(公開名`OnSelectionConfirmed`) — 選択確定を通知するイベント。
- `_isAbilityMenuHidden : ReactiveProperty<bool>`(公開名`IsAbilityMenuHidden`) — アビリティ一覧の非表示演出(選択されたアビリティの退場演出)が完了しているかどうか。View側が演出の開始/終了に合わせて`NotifyAbilityMenuHidden`を呼び、`BattleLoop`はこれが`true`になるまで`EndTurn`(ターンノードの消化)を待機する。
- `LastConfirmedAbility : AbilityDataAsset`(読み取り専用) — 直近に確定したアビリティ。Viewが非表示演出で「選択されたアビリティ」を判定するために使う。`AbilitySelectElements`をクリアする直前に必ず更新される単純なフィールドのため、(`OnSelectionConfirmed`のようなイベント経由とは違い)購読タイミングに依存せず参照時点で必ず最新の値になる。

## 各メソッドの解説

### StartSelection
- 手番キャラのアビリティ選択を開始する(プレイヤー手番開始時に呼ばれる想定)。
- `_actor`/`_characters`を保存し、`_isSelectingAlly`を`false`にリセットしたうえで、`actor.Abilities`から[AbilitySelectElement](AbilitySelectElement.md)のリストを、`_characters`から敵陣営かつ生存中のキャラの[TargetSelectElement](TargetSelectElement.md)のリストを構築する。
- 引数
  - actor: 手番キャラ。
  - characters: 戦闘参加中の全キャラクター。

### Confirm
- State AでFire時、その瞬間の両カーソル位置を渡して確定を試みる。SingleAllyならState B(味方選択)へ遷移し、それ以外は候補が揃っていればその場で選択を確定する。
- State B中(`_isSelectingAlly.Value == true`)は何もしない。
- `Ability.Target == AbilityTarget.SingleAlly`の場合、`_pendingAbility`/`_pendingEnemyTarget`に保存し、生存中の味方キャラから`_allyTargetSelectElements`を構築して`_isSelectingAlly`を`true`にし戻る。
- それ以外は`LastConfirmedAbility`を確定させ`_abilitySelectElements`を空リストにしてから`_onSelectionConfirmed`を発火する。`OnSelectionConfirmed`は`BattleLoop`側の継続処理(EndTurn等)の引き金になるため、View側の状態更新(`LastConfirmedAbility`の確定→一覧クリアによる非表示演出の開始)を必ず先に完了させている。
- [BattleCursorSystem](BattleCursorSystem.md).`OnFire`から呼ばれる。
- 引数
  - abilityIndex: 確定時点のアビリティカーソル位置。
  - enemyTargetIndex: 確定時点の敵ターゲットカーソル位置。

### ConfirmAlly
- State BでFire時、味方ターゲットカーソル位置を渡して選択を確定する。State A中(`_isSelectingAlly.Value == false`)は何もしない。
- `Confirm`と同様に`LastConfirmedAbility`の確定→一覧クリアを先に行ってから`_onSelectionConfirmed`を発火し、`_isSelectingAlly`を`false`に戻す。
- [BattleCursorSystem](BattleCursorSystem.md).`OnFire`(State B時)から呼ばれる。
- 引数
  - allyTargetIndex: 確定時点の味方ターゲットカーソル位置。

### CancelAllySelect
- State BでCancel時、味方選択をやめてState Aに戻る(`_isSelectingAlly`を`false`に戻すのみ)。State A中は何もしない。
- [BattleCursorSystem](BattleCursorSystem.md)のCancel入力ハンドラから直接呼ばれる。

### NotifyAbilityMenuHidden
- `_isAbilityMenuHidden`を引数の値で更新するだけの単純なセッター。アビリティ一覧の非表示演出(View側)の開始/終了通知に使う。
- 引数
  - isHidden: 非表示演出が完了しているかどうか。

## 用途
- [BattleCursorSystem](BattleCursorSystem.md)が入力(移動/確定/キャンセル)をこのクラスの各メソッド呼び出しに変換する仲介役を担う。
- [BattleLoop](BattleLoop.md)(呼び出し元として言及)が`StartSelection`でプレイヤー手番を開始し、`OnSelectionConfirmed`をawaitで受け取って`AbilityExecutor.Execute`へ処理を渡す。

## 協働クラス
- [AbilitySelectElement](AbilitySelectElement.md) / [TargetSelectElement](TargetSelectElement.md) — 各選択肢リストの要素型。
- [BattleCursorSystem](BattleCursorSystem.md) — カーソル入力をこのクラスの各メソッドへ変換する側。
- [BattleAbilitySelection](BattleAbilitySelection.md) — `OnSelectionConfirmed`のペイロード型。同一ファイル内に定義。
- [AbilitySelect_ChildView](AbilitySelect_ChildView.md) / [Target_ChildView](Target_ChildView.md) — `AbilitySelectElements`/`EnemyTargetSelectElements`/`AllyTargetSelectElements`を購読して表示する側。
- [BattleLoop](BattleLoop.md) — `StartSelection`の呼び出し元、`OnSelectionConfirmed`の購読先。
