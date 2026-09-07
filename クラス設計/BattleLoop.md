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
- publicなエントリーポイント。戦闘開始演出完了を待ってから、勝敗が決まるまで「行動者決定→ターン表示演出待ち→プレイヤー/敵の手番処理→アビリティメニュー非表示演出待ち→EndTurn」というループを回し続ける。
- Battleシーンの初期化処理(戦闘開始時)から1回だけ呼ばれ、戦闘終了まで待機され続ける想定。
- 引数
  - cancellation: 戦闘ループ全体を中断するためのCancellationToken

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
