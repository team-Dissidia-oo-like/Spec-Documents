---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Result/BattleResultState.cs
---

# BattleResultState

## 概要
戦闘の勝敗が確定したかどうか、確定した場合はどちらが勝利したかを表す、単純な`ReactiveProperty`のラッパー。[BattleIntroState](BattleIntroState.md)と同型で、初期値`null`(未確定)で保持し、`Notify`が呼ばれるとその`BattleResult`の値に切り替わる。

あわせて、勝敗演出(登場アニメーション)が再生完了したかどうかを表す`IsPresentationComplete`を持つ(初期値`false`)。[BattleResult_ParentView](BattleResult_ParentView.md)の登場アニメーション完了時に`true`へ切り替わり、[BattleResultManager](BattleResultManager.md)はこれがtrueになるまで決定入力での遷移を保留する。

```c#
public class BattleResultState
{
    readonly ReactiveProperty<BattleResult?> _result = new(null); // 未確定の間はnull
    public ReadOnlyReactiveProperty<BattleResult?> Result => _result;

    readonly ReactiveProperty<bool> _isPresentationComplete = new(false); // 演出再生完了まではfalse
    public ReadOnlyReactiveProperty<bool> IsPresentationComplete => _isPresentationComplete;

    public void Notify(BattleResult result) => _result.Value = result;

    public void NotifyPresentationComplete() => _isPresentationComplete.Value = true;
}
```

## 各メソッドの解説

### Notify
- `_result`を引数の`BattleResult`にするpublicメソッド。
- [BattleInitializer](BattleInitializer.md).`StartAsync`が、[BattleLoop](BattleLoop.md).`RunAsync`の戻り値を受けて呼ぶ想定。
- 引数
  - result: 確定した`BattleResult`(`PlayerVictory`/`EnemyVictory`)。

### NotifyPresentationComplete
- `_isPresentationComplete`を`true`にするpublicメソッド。`Result`とは独立したプロパティで、`Notify`の呼び出しには影響しない。
- [BattleResult_ViewModel](BattleResult_ViewModel.md).`NotifyPresentationComplete`経由で、[BattleResult_ParentView](BattleResult_ParentView.md)の登場アニメーション(DOTween)完了コールバックから呼ばれる想定。
- 引数
  - なし

## 用途
- [BattleResult_ViewModel](BattleResult_ViewModel.md)が`Result`を購読し、演出表示のトリガーとして使う。
- [BattleResultManager](BattleResultManager.md)が`Result.CurrentValue`と`IsPresentationComplete.CurrentValue`を参照し、決定入力を受けた際に遷移してよいか(勝敗確定済み、かつ演出再生完了済みか)を判定する。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md)が`Result.CurrentValue`を参照し、戦闘終了演出表示中にEscキーでポーズを開始してしまわないよう判定する(No.147で追加)。

## 協働クラス
- [BattleInitializer](BattleInitializer.md) — `Notify`の唯一の呼び出し元。
- [BattleResult_ViewModel](BattleResult_ViewModel.md) — `Result`の購読元、`NotifyPresentationComplete`の中継元。
- [BattleResultManager](BattleResultManager.md) — `Result.CurrentValue`・`IsPresentationComplete.CurrentValue`の参照元。
- [BattlePauseCursorSystem](BattlePauseCursorSystem.md) — `Result.CurrentValue`の参照元(ポーズ開始抑止の判定)。
