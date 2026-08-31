---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/Turn_ParentView.cs
---

# Turn_ParentView

## 概要
- ターン順ストリップを、Turn_ViewModel.UpcomingTurnsに合わせて更新するMonoBehaviour。初回は全スロットをスナップ配置するだけ、以降の更新は必ず「先頭が1件消化されて全体が1つ左へずれた」ことを意味するため、差分比較はせず毎回シフトアニメーションとして扱う。
- 更新が短時間に連続で発火した場合でもシフト演出が重ならないよう、更新内容をキュー(`_pendingShifts`)に積んで前の演出が完全に終わってから次を開始する。表示は戦闘開始演出([BattleIntro_ViewModel](BattleIntro_ViewModel.md).IsIntroFinished)完了後に切り替える。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。viewModelをフィールドに保持し、viewModel.UpcomingTurnsをUpdateNodesに、battleIntroViewModel.IsIntroFinishedをShowIfIntroFinishedにそれぞれ購読させる。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: Turn_ViewModel(先読みターン順一覧UpcomingTurnsを持つ)がDIされる
  - battleIntroViewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(戦闘開始演出の完了状態IsIntroFinishedを持つ)がDIされる

### ShowIfIntroFinished
- private。isFinishedがfalseなら何もせず、trueのときだけ`_canvasGroup`のalpha/interactable/blocksRaycastsを表示状態に切り替える。
- Construct内で購読したbattleIntroViewModel.IsIntroFinishedの値が変化するたびに呼ばれる(実質、戦闘開始演出完了時の1回のみ想定)。
- 引数
  - isFinished: 戦闘開始演出(FieldCharacter_ParentViewによる配置)が完了したかどうか

### UpdateNodes
- private。`_isInitialized`がfalseならSpawnInitialへ委譲して終了。それ以外はviewModel.NotifyTurnDisplayReady(false)で演出中であることを通知したうえで、nodesを`_pendingShifts`へ積み、ProcessNextIfIdleを呼ぶ。
- Construct内で購読したviewModel.UpcomingTurnsの値が変化するたびに呼ばれる。
- 引数
  - nodes: Turn_ViewModel.UpcomingTurnsの最新値(直近の手番から末尾までの先読みTurnNode一覧)

### ProcessNextIfIdle
- private。`_isAnimating`中なら何もしない。`_pendingShifts`が空ならviewModel.NotifyTurnDisplayReady(true)で全演出完了を通知して終了。それ以外は`_isAnimating`をtrueにし、キューの先頭を取り出してShiftNodesへ渡す。
- UpdateNodesの末尾、およびShiftRemainingAndSpawnNewestの演出完了コールバックから呼ばれる。
- 引数
  - (なし。`_pendingShifts`/`_isAnimating`を直接参照する)

### SpawnInitial
- private。`_slotPositions`の件数がnodes.Countに対して不足していればエラーログを出して打ち切る。十分な件数があれば、各nodeについてCreateNodeでノードを生成して`_instances`に積み、`_isInitialized`をtrueにする。
- UpdateNodesから、`_isInitialized`がfalse(初回更新)のときに呼ばれる。
- 引数
  - nodes: 初期表示するTurnNode一覧(Turn_ViewModel.UpcomingTurnsの初回値)

### ShiftNodes
- private。`_instances`の先頭(消化されたターン)を取り除き、拡大+フェードアウトのDOTween.Sequenceを組み立てて再生する。完了時にそのGameObjectをDestroyし、ShiftRemainingAndSpawnNewestを呼ぶ。
- ProcessNextIfIdleから、キューの先頭を取り出した直後に呼ばれる。
- 引数
  - nodes: このシフトで反映すべき最新のTurnNode一覧(`_pendingShifts`から取り出された1件)

### ShiftRemainingAndSpawnNewest
- private。残った各インスタンスにSetup(nodes[i])で最新内容を反映しつつ、1つ左のスロットへDOAnchorPosでスライドさせるSequenceを組み立てる。末尾には新規ノードをCreateNodeで生成し、`_spawnPosition`から末尾スロットへスライドインさせる。全完了時に`_isAnimating`をfalseに戻しProcessNextIfIdleを呼ぶ。
- ShiftNodesの退場アニメーション完了コールバックから呼ばれる。
- 引数
  - nodes: ShiftNodesから引き継がれた、このシフトで反映すべき最新のTurnNode一覧

### CreateNode
- private。`_nodePrefab`を`_nodeRoot`配下にInstantiateし、RectTransformにpositionを設定した上で、TurnNode_ChildViewコンポーネントを取得してSetup(node)を呼び、そのコンポーネントを返す。いずれかが見つからない場合はエラーログを出す。
- SpawnInitial内のforループ、およびShiftRemainingAndSpawnNewest内の末尾ノード生成箇所から呼ばれる。
- 引数
  - node: 生成するノードに紐づけるTurnNode(手番キャラクターと順序を表す値オブジェクト)
  - position: そのノードの配置先座標(Inspectorで設定された`_slotPositions[i]`、または新規スポーン時は`_spawnPosition`)
