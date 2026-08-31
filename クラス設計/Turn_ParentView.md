---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/Turn_ParentView.cs
---

# Turn_ParentView

## 概要
- ターン順ストリップ(画面上部などに並ぶ、これから行動するキャラクターのアイコン列)の表示・アニメーションを担うView。[Turn_ViewModel](Turn_ViewModel.md).`UpcomingTurns`の更新に合わせてノード列を更新する(`Turn_ParentView.cs:7-11`のクラスコメント)。
- 設計上の前提: 初回は全スロットをスナップ配置するだけ、以降の更新は必ず「先頭が1件消化されて全体が1つ左へずれた」ことを意味するため、差分比較はせず**毎回シフトアニメーションとして扱う**([TurnManager](TurnManager.md)が`AdvanceTurn`のたびに1回だけ更新を発火する前提に依拠している)。
- 更新が短時間に連続で発火した場合(例: プレイヤーの`EndTurn`直後に敵の`EndTurn`が続く)でもシフト演出が重ならないよう、`Queue<IReadOnlyList<TurnNode>>`(`_pendingShifts`)に積んで前の演出が完全に終わってから次を開始する。

## フィールド
- インスペクター設定: `_nodeRoot`(ノードの親Transform)・`_nodePrefab`(`TurnNode_ChildView`のプレハブ)・`_slotPositions`(index 0 = 直近の手番 … 末尾 = 一番先の予測、のスロット座標列)・`_spawnPosition`(新規ノードが末尾スロットへスライドインしてくる開始位置)・`_shiftDuration`/`_shiftEase`(シフトアニメーションの時間/イージング)・`_exitScale`/`_exitDuration`(消化ノードの拡大退場アニメーション)・`_canvasGroup`(戦闘開始演出が完了するまで非表示にしておくためのCanvasGroup、初期値`alpha:0`)。
- `_viewModel : Turn_ViewModel` — DIで注入。
- `_isInitialized : bool` — 初回スナップ配置が完了したか。
- `_isAnimating : bool` — 現在シフトアニメーションを再生中か。
- `_instances : List<TurnNode_ChildView>` — 現在表示中のノードインスタンス列。
- `_pendingShifts : Queue<IReadOnlyList<TurnNode>>` — 未処理のシフト要求のキュー。

## メソッド

### Construct(viewModel, battleIntroViewModel) — `[Inject]`
- `_viewModel.UpcomingTurns`を`UpdateNodes`に、`battleIntroViewModel.IsIntroFinished`を`ShowIfIntroFinished`に、それぞれ`Subscribe`する(`Turn_ParentView.cs:31-38`)。

### ShowIfIntroFinished(isFinished)
- 戦闘開始演出(`FieldCharacter_ParentView`、本バッチのスコープ外)の完了通知を受けて、`_canvasGroup`を`alpha:1`・操作可能・レイキャスト有効にする(`Turn_ParentView.cs:41-47`)。

### UpdateNodes(nodes)
- 未初期化なら`SpawnInitial`で初回スナップ配置。
- 初期化済みなら[Turn_ViewModel](Turn_ViewModel.md).`NotifyTurnDisplayReady(false)`を呼んで演出開始を通知し、更新内容を`_pendingShifts`にキューイングして`ProcessNextIfIdle`を呼ぶ(`Turn_ParentView.cs:49-60`)。

### ProcessNextIfIdle
- アニメーション中なら何もしない。キューが空なら[Turn_ViewModel](Turn_ViewModel.md).`NotifyTurnDisplayReady(true)`を呼んで演出完了を通知して終了。そうでなければキューから1件取り出して`ShiftNodes`を開始する(`Turn_ParentView.cs:62-73`)。
- この「キューが空になった時点で初めてReady通知」という構造が、[BattleLoop](BattleLoop.md)の`WaitForTurnDisplayReadyAsync`が連続シフトの最後まで正しく待てる理由になっている。

### SpawnInitial(nodes)
- `_slotPositions`の件数が`nodes.Count`未満ならエラーログを出して中断(インスペクター設定不備の検知)。そうでなければ各ノードを対応するスロット位置に`CreateNode`で生成し、`_isInitialized = true`とする(`Turn_ParentView.cs:75-88`)。

### ShiftNodes(nodes)
- 先頭(消化されたターン)のノードを`_instances`から取り除き、拡大(`DOScale`)+フェードアウトの`DOTween.Sequence`を再生する(`Turn_ParentView.cs:90-105`)。このアニメーションが完全に終わるまで、左シフト/新規ノードのスライドインは開始しない設計。
- `OnComplete`でノードを`Destroy`し、`ShiftRemainingAndSpawnNewest`へ続ける。

### ShiftRemainingAndSpawnNewest(nodes)
- 残った各ノードを`Setup(nodes[i])`で最新の`TurnNode`内容に更新しつつ、1つ左のスロットへ`DOAnchorPos`でスライドさせる(すべて同一`Sequence`に`Join`し同時再生)(`Turn_ParentView.cs:107-122`)。
- 末尾に新しいノードを`_spawnPosition`から生成し、末尾スロットへスライドインさせる。
- `OnComplete`で`_isAnimating = false`とし、`ProcessNextIfIdle`を再度呼んでキューの次の要求を処理する(`Turn_ParentView.cs:125-129`)。

### CreateNode(node, position)
- プレハブをインスタンス化し、`RectTransform`/`TurnNode_ChildView`コンポーネントの存在チェック(無ければエラーログ)を行った上で、位置設定と`Setup(node)`を行う(`Turn_ParentView.cs:132-145`)。

## 協働クラス
- [Turn_ViewModel](Turn_ViewModel.md): `UpcomingTurns`の購読元、`NotifyTurnDisplayReady`の通知先。
- [TurnNode](TurnNode.md): 表示するノードの内容(`Actor`/`TurnOrder`)。
- [BattleLoop](BattleLoop.md): `IsTurnDisplayReady`(このViewの演出状態)を間接的に待機する側(直接の依存はないが、演出の完了/開始通知を介して同期する)。
