---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Result/BattleResultManager.cs
---

# BattleResultManager

## 概要
[BattleInput](BattleInput.md)の`OnFireEvent`(通常はアビリティ選択の決定入力として使われる)を購読し、[BattleResultState](BattleResultState.md).`Result`に値が入っており(=勝敗確定済み)、かつ`IsPresentationComplete`が`true`(=[BattleResult_ParentView](BattleResult_ParentView.md)の登場アニメーション再生完了済み)の場合のみ[BattleResultService](BattleResultService.md).`ReturnToEdit`を呼ぶ。演出再生中に決定入力でシーン遷移してしまわないようにするため、No.160で`IsPresentationComplete`の判定を追加した。専用の入力アクションは新設せず、既存のFire入力をそのまま流用する(理由は[戦闘終了演出(勝利・敗北)](../機能/戦闘終了演出(勝利・敗北).md)「設計判断: 決定入力に既存のOnFireEventを流用する」参照)。

[BattlePauseCursorSystem](BattlePauseCursorSystem.md)と同様、誰からも依存注入されない(公開メンバーを持たない)クラスのため、`BattleLifetimeScope.Configure`内で`RegisterBuildCallback`により明示的にResolveし、コンストラクタ実行(=購読開始)を強制する必要がある。

本クラスの責務は「決定入力→Editシーンへの遷移」のみに意図的に限定している。戦闘終了演出表示中に他の入力(Escキーによるポーズ開始等)を抑止する処理は本クラスには持たせず、各入力の発生元側([BattlePauseCursorSystem](BattlePauseCursorSystem.md)等)が[BattleResultState](BattleResultState.md).`Result`を直接参照して自分自身の判断で抑止する設計とした(レビュー指摘により明記。理由: 「結果画面表示中に何を無効化すべきか」は入力の種類ごとに異なり、本クラスが一元的に把握・管理する情報ではないため、各入力の管理主体に判断を委ねる方が責務が明確になる)。

## フィールド/プロパティ
- 保持フィールド無し(コンストラクタで受け取った`battleResultState`/`battleResultService`はローカル変数のクロージャとして購読ハンドラ内に閉じ込め、フィールドとしては保持しない)。

## 各メソッドの解説

### コンストラクタ
- `battleInput.OnFireEvent`を購読し、`battleResultState.Result.CurrentValue`が`null`でなく、かつ`battleResultState.IsPresentationComplete.CurrentValue`が`true`であれば`battleResultService.ReturnToEdit()`を呼ぶ。
- VContainerによるDI解決時に、`BattleResultManager`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる(前述の通り`RegisterBuildCallback`による明示Resolveが必要)。
- 引数
  - battleInput: [BattleInput](BattleInput.md)(`OnFireEvent`の供給元)がDIされる。
  - battleResultState: [BattleResultState](BattleResultState.md)(`Result.CurrentValue`・`IsPresentationComplete.CurrentValue`の参照元)がDIされる。
  - battleResultService: [BattleResultService](BattleResultService.md)(`ReturnToEdit`の呼び出し先)がDIされる。

## 用途
- 戦闘終了演出表示中、Fire入力からEditシーンへの遷移までの入力経路を担う。

## 協働クラス
- [BattleInput](BattleInput.md) — `OnFireEvent`の供給元。
- [BattleResultState](BattleResultState.md) — `Result.CurrentValue`・`IsPresentationComplete.CurrentValue`の参照元。
- [BattleResultService](BattleResultService.md) — `ReturnToEdit`の呼び出し先。
