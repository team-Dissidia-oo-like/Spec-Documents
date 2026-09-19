---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Rules/BattleLoop.cs
---

# BattleLoop

## 概要
- TurnManagerを実際に周回させ、いずれかの陣営が全滅するまでターンを進行させる戦闘全体のメインループ。RunAsyncが唯一のpublicエントリーポイントで、BattleResult(PlayerVictory/EnemyVictory、enumとしてこのファイル内で定義)が確定するまで内部でawaitし続ける。
- 手番ごとに[BattleIntroState](BattleIntroState.md)(初回のみ)/TurnManager.IsTurnDisplayReady/BattleMenuManager.IsAbilityMenuHidden/AbilityMotionState.OnMotionFinishedなど、複数のView側演出完了通知をUniTaskCompletionSourceでラップして待機する「演出待ちの直列化」を担う。
- プレイヤー手番ではBattleMenuManagerにアビリティ選択を開始させて選択完了(OnSelectionConfirmed)を待ち、敵手番では手持ち先頭のアビリティを対象未指定で実行する最小限のAIとして振る舞う。いずれの場合もAbilityExecutor.Executeへ選択結果を渡して行動効果を確定させ、モーション再生完了を待ってから次のターンへ進む。
- TurnManager.AdvanceTurn/EndTurnを直接呼び出しており、ターン進行システムが「呼び出し元(バトルフロー)の責務」としていた行動処理の実体を担うクラスにあたる。

## 各メソッドの解説

### RunAsync
- publicなエントリーポイント。戦闘開始演出完了を待ってから、勝敗が決まるまで「行動者決定→ターン表示演出待ち→プレイヤー/敵の手番処理→アビリティメニュー非表示演出待ち→HPストッパー解除の確定と通知演出待ち→EndTurn」というループを回し続ける。
- Battleシーンの初期化処理(戦闘開始時)から1回だけ呼ばれ、戦闘終了まで待機され続ける想定。
- HPストッパーの発動・解除確定は、手番処理が終わった後・`TurnManager.EndTurn`を呼ぶ前に[HpStopperManager](HpStopperManager.md).`CollectActivationMessages()`と`CommitPendingReleases()`を呼ぶ形で行う。両者の戻り値(発動メッセージ・解除メッセージ)を連結し、1件以上あるときだけ、まず`WaitForTotalDamagePopupGoneAsync`で終了時合計ダメージポップアップの消滅を待ち、各メッセージを[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`RequestNotice`してから`WaitForStopperReleaseNoticeAsync`で通知演出の完了を待つ。この位置で止めることで、`EndTurn`→`RefreshUpcomingTurns`を起点に走る[Turn_ParentView](Turn_ParentView.md)のターンアイコン退場・左シフトが、演出の後に始まる(詳細は[敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。
- 発動と解除は同じ段について同一ターン中に両方起きることは無い(発動していない段の解除条件はそもそも評価されない、[HpStopperManager](HpStopperManager.md)参照)ため、両者の戻り値は単純に連結してよい。
- 解除の確定を[AbilityMotionState](AbilityMotionState.md).`OnMotionFinished`の購読ではなくこのループからの明示的な呼び出しにしているのは、このクラス自身も同じイベントを購読しており、両者が購読すると購読順に依存して「解除の確定が先か、ターン進行が先か」が変わってしまうため。
- 終了時合計ダメージポップアップの消滅待ちを挟んでいるのは、合計ダメージポップアップ([DamagePopup_ParentView](DamagePopup_ParentView.md))と発動・解除通知がどちらも同じ`OnMotionFinished`を起点に表示され始め、待たずに表示すると画面上で重なってしまうため(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで指摘)。[Turn_ParentView](Turn_ParentView.md)がターンアイコンの退場演出開始を合計ダメージポップアップの消滅まで待っているのと同じ考え方をここでも踏襲している。
- 引数
  - cancellation: 戦闘ループ全体を中断するためのCancellationToken

```csharp
if (actor.Team == CharacterTeam.Player)
{
    await ExecutePlayerTurnAsync(actor, cancellation);
}
else
{
    await ExecuteEnemyTurnAsync(actor, cancellation);
}

// HPストッパーの発動(HPが初めてStopHpに達した)・解除をここで確定させる。いずれかが発生した
// 場合は、終了時合計ダメージポップアップが消えるのを待ってから通知メッセージを表示し、
// 表示が終わるまでターン進行を止める(EndTurnより前で止めることで、ターンアイコンの
// 左シフトが演出の後になる)。発動と解除は同じ段について同一ターン中に両方起きることは無いため
// (発動していない段の解除条件はそもそも評価されない)、単純に連結してよい
var activationMessages = _hpStopperManager.CollectActivationMessages();
var releaseMessages = _hpStopperManager.CommitPendingReleases();
var stopperMessages = activationMessages.Concat(releaseMessages).ToList();
if (stopperMessages.Count > 0)
{
    await WaitForTotalDamagePopupGoneAsync(cancellation);

    foreach (var message in stopperMessages)
    {
        _hpStopperReleaseNoticeState.RequestNotice(message);
    }

    await WaitForStopperReleaseNoticeAsync(cancellation);
}

_turnManager.EndTurn(actor);
```

### ExecutePlayerTurnAsync
- プレイヤー手番の処理。BattleMenuManager.StartSelectionで選択を開始し、選択確定(WaitForSelectionAsync)を待つ。SingleAllyのみAllyTargetを、それ以外は常設のEnemyTargetを実際の対象として選び、AbilityExecutor.Executeを呼んだ後、モーション再生完了を待つ。
- RunAsyncのループ内で、手番キャラがCharacterTeam.Playerのときに呼ばれる。
- 引数
  - actor: 手番のプレイヤーキャラクターのCharacterStatus
  - cancellation: RunAsyncから引き継がれたCancellationToken

### ExecuteEnemyTurnAsync
- 敵手番の最小限のAI処理。アビリティを持たない場合は何もせず終了、持っていれば常に手持ち先頭のアビリティを対象未指定(AbilityExecutor側のフォールバックで、生存している相手の先頭。[#143](https://app.notion.com/p/3d45414bc8b781b1b18fd52ae6854415)で戦闘不能キャラを除外するよう修正)で実行し、モーション再生完了を待つ。
- RunAsyncのループ内で、手番キャラがCharacterTeam.Enemyのときに呼ばれる。
- 引数
  - actor: 手番の敵キャラクターのCharacterStatus
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForMotionFinishedAsync
- AbilityMotionState.OnMotionFinishedの次の1回の発火をUniTaskCompletionSourceでラップして待つprivateヘルパー。発火時に購読を解除しTrySetResultする。cancellation発火時も購読解除しTrySetCanceledする。
- ExecutePlayerTurnAsync/ExecuteEnemyTurnAsyncそれぞれの末尾で、AbilityExecutor.Execute呼び出し後に呼ばれる。
- 引数
  - cancellation: 呼び出し元から引き継がれたCancellationToken

### WaitForIntroFinishedAsync
- BattleIntroState.IsFinishedがtrueになるのを待つprivateヘルパー。既にfalseの通知は無視し、trueになった時点で購読解除しTrySetResultする。
- RunAsyncの冒頭、ループに入る前に1回だけ呼ばれる。
- 引数
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForTurnDisplayReadyAsync
- TurnManager.IsTurnDisplayReadyがtrueになるのを待つprivateヘルパー。falseの通知は無視し、trueになった時点で購読解除しTrySetResultする。
- RunAsyncのループ内で、TurnManager.AdvanceTurnの直後に毎回呼ばれる。
- 引数
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForAbilityMenuHiddenAsync
- BattleMenuManager.IsAbilityMenuHiddenがtrueになるのを待つprivateヘルパー。falseの通知は無視し、trueになった時点で購読解除しTrySetResultする。
- RunAsyncのループ内で、手番処理(ExecutePlayerTurnAsync/ExecuteEnemyTurnAsync)の直後、TurnManager.EndTurnを呼ぶ前に毎回呼ばれる。
- 引数
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForTotalDamagePopupGoneAsync
- [TotalDamagePopupState](TotalDamagePopupState.md).`IsVisible`がfalseになるのを待つprivateヘルパー。`IsVisible.CurrentValue`が既にfalseなら購読すらせず即座に返る。trueの場合のみ他の待機ヘルパーと同じくUniTaskCompletionSourceでラップし、falseになった時点で購読解除しTrySetResultする。
- RunAsyncのループ内で、[HpStopperManager](HpStopperManager.md).`CollectActivationMessages()`/`CommitPendingReleases()`の連結結果が1件以上のメッセージを返したときにだけ呼ばれる。[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`RequestNotice`を呼ぶ**前**に呼ぶことで、終了時合計ダメージポップアップと発動・解除通知が画面上で重ならないようにする。
- [Turn_ParentView](Turn_ParentView.md).`ShiftNodes`が同じ`TotalDamagePopupState.IsVisible`をView側で購読して退場アニメーション開始を遅らせているのと同じ考え方([#134](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0))を、こちらはModel層のBattleLoopで行っている。
- 引数
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForStopperReleaseNoticeAsync
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`IsPlaying`がfalseになるのを待つprivateヘルパー。他の待機ヘルパーと同じくUniTaskCompletionSourceでラップし、falseになった時点で購読解除しTrySetResultする。
- RunAsyncのループ内で、[HpStopperManager](HpStopperManager.md)の発動・解除メッセージの連結結果が1件以上あり、`WaitForTotalDamagePopupGoneAsync`と各メッセージの`RequestNotice`呼び出しが済んだ後にだけ呼ばれる。発動も解除も無い手番では待機自体が発生しない。
- `RequestNotice`は同期的に`IsPlaying`をtrueにしてから戻るため、この待機に入った時点で必ず「表示中」になっている(待った瞬間に既にfalseで素通りする、という取りこぼしは起きない)。
- 引数
  - cancellation: RunAsyncから引き継がれたCancellationToken

### WaitForSelectionAsync
- BattleMenuManager.OnSelectionConfirmedの次の1回の発火をUniTaskCompletionSource\<BattleAbilitySelection\>でラップして待つprivateヘルパー。発火時に購読解除しTrySetResultで選択結果を返す。
- ExecutePlayerTurnAsyncから、BattleMenuManager.StartSelection呼び出し直後に呼ばれる。
- 引数
  - cancellation: 呼び出し元から引き継がれたCancellationToken

### TryGetResult
- 敵陣営が全滅していればPlayerVictory、プレイヤー陣営が全滅していればEnemyVictoryをresultに設定してtrueを返し、どちらも全滅していなければfalseを返すprivateな判定メソッド。
- RunAsyncのループ先頭で、次の行動者を決定する前に毎回呼ばれる。
- 引数
  - なし(戻り値はout引数resultに設定される)
