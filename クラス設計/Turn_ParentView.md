---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/Turn_ParentView.cs
---

# Turn_ParentView

## 概要
- ターン順ストリップを、Turn_ViewModel.UpcomingTurnsに合わせて更新するMonoBehaviour。初回は全スロットをスナップ配置するだけ、以降の更新は必ず「先頭が1件消化されて全体が1つ左へずれた」ことを意味するため、差分比較はせず毎回シフトアニメーションとして扱う。
- 更新が短時間に連続で発火した場合でもシフト演出が重ならないよう、更新内容をキュー(`_pendingShifts`)に積んで前の演出が完全に終わってから次を開始する。表示は戦闘開始演出([BattleIntro_ViewModel](BattleIntro_ViewModel.md).IsIntroFinished)完了後に切り替える。
- 上記のUpcomingTurns経由の更新とは別に、各ノード([TurnNode_ChildView](TurnNode_ChildView.md))が担当キャラの戦闘不能を検知して発火する`ActorDied`を購読し、`OnActorDied`でそのノードだけを即座に退場させる([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。これはUpcomingTurns自体の再計算を待たない見た目上の近似的な詰め直しであり、正式な並び順は次のEndTurnで補正される。
- 通常のターン消化(`ShiftNodes`)による退場アニメーションは、終了時合計ダメージポップアップ([TotalDamagePopupState](TotalDamagePopupState.md).IsVisible)が表示中の間は開始を待つ([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加。詳細は[ターン進行システム(CTBゲージ式)](../機能/ターン進行システム(CTBゲージ式).md)「終了時合計ダメージポップアップ待ち」節参照)。戦闘不能による即時退場(`OnActorDied`)はこの待機の対象外。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。viewModel・totalDamagePopupStateをフィールドに保持し、viewModel.UpcomingTurnsをUpdateNodesに、battleIntroViewModel.IsIntroFinishedをShowIfIntroFinishedにそれぞれ購読させる。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: Turn_ViewModel(先読みターン順一覧UpcomingTurnsを持つ)がDIされる
  - battleIntroViewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(戦闘開始演出の完了状態IsIntroFinishedを持つ)がDIされる
  - totalDamagePopupState: [TotalDamagePopupState](TotalDamagePopupState.md)(合計ダメージポップアップの表示中フラグIsVisibleを持つ)がDIされる([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)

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
- private。`_instances`の先頭(消化されたターン)を取り除く。`_totalDamagePopupState.IsVisible.CurrentValue`がtrueの間(終了時合計ダメージポップアップ表示中)はStartExitの呼び出しを待つ: `IsVisible`を購読し、falseに変化した時点で`DOVirtual.DelayedCall(_totalDamagePopupExitDelay, ...)`(既定1.5秒。消滅直後だと間が詰まって見えるための追加の余白、[#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)を経てStartExitを呼ぶ。この購読は`.AddTo(this)`でこのMonoBehaviourのライフタイムに紐付けており、発火前にこのGameObjectが破棄された場合(シーン遷移・戦闘離脱等)は自動的に破棄される([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)のPRレビューで指摘され追加)。`IsVisible`が既にfalse(単発ヒット等でポップアップが表示されていない)場合は待たずに即座にStartExitを呼ぶ。
- ProcessNextIfIdleから、キューの先頭を取り出した直後に呼ばれる。
- 引数
  - nodes: このシフトで反映すべき最新のTurnNode一覧(`_pendingShifts`から取り出された1件)

### StartExit — [#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加
- private。BuildExitSequenceで退場アニメーションを再生する。完了時にそのGameObjectをDestroyし、ShiftRemainingAndSpawnNewestを呼ぶ(ShiftNodesから切り出す前の元の処理そのもの)。
- ShiftNodesから、即座に(合計ポップアップ非表示時)またはIsVisibleがfalseに変化・追加の待機を終えた後に呼ばれる。
- 引数
  - exiting: 退場させる対象の[TurnNode_ChildView](TurnNode_ChildView.md)
  - nodes: ShiftNodesから引き継がれた、このシフトで反映すべき最新のTurnNode一覧

### BuildExitSequence — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
- private。指定ノードの拡大(`RectTransform.DOScale(_exitScale, _exitDuration)`)とフェードアウト(`view.JoinFadeOut`)を1つのDOTween.Sequenceにまとめて返す。ターン消化時(ShiftNodes)と戦闘不能による即時退場(OnActorDied)の両方が同じ見た目のアニメーションを再生するために共有される。
- ShiftNodes、OnActorDiedの両方から呼ばれる。
- 引数
  - view: 退場させる対象の[TurnNode_ChildView](TurnNode_ChildView.md)

### OnActorDied — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
- private。BuildExitSequenceで退場アニメーションを再生し、完了後にRemoveAndCloseGapを呼ぶ。UpcomingTurnsのキュー(`_pendingShifts`)は経由せず、即座に処理する。
- CreateNodeで購読した対象[TurnNode_ChildView](TurnNode_ChildView.md).ActorDiedが発火するたびに呼ばれる。
- 引数
  - view: 戦闘不能になった担当キャラのノード

### RemoveAndCloseGap — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
- private。`_instances`内でのviewの位置を探し、見つかれば取り除いてDestroyし、それ以降の各インスタンスを1つ前のスロット位置(`_slotPositions[i]`)へDOAnchorPosでスライドさせる。既に別の更新(通常のShiftNodes)で取り除かれていた場合は何もしない。
- OnActorDiedの退場アニメーション完了コールバックから呼ばれる。
- 引数
  - view: 取り除く対象の[TurnNode_ChildView](TurnNode_ChildView.md)

### ShiftRemainingAndSpawnNewest
- private。残った各インスタンスにSetup(nodes[i])で最新内容を反映しつつ、1つ左のスロットへDOAnchorPosでスライドさせるSequenceを組み立てる。末尾は`_instances.Count`が`nodes.Count`に満たない分だけCreateNodeで生成し、それぞれ`_spawnPosition`から対応する末尾スロットへスライドインさせる(通常は1件だが、RemoveAndCloseGapで事前に複数件減っている場合は複数件になる。[#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で一般化)。全完了時に`_isAnimating`をfalseに戻しProcessNextIfIdleを呼ぶ。
- ShiftNodesの退場アニメーション完了コールバックから呼ばれる。
- 引数
  - nodes: ShiftNodesから引き継がれた、このシフトで反映すべき最新のTurnNode一覧

### CreateNode
- private。`_nodePrefab`を`_nodeRoot`配下にInstantiateし、RectTransformにpositionを設定した上で、TurnNode_ChildViewコンポーネントを取得してSetup(node)を呼び、そのコンポーネントを返す。あわせて[TurnNode_ChildView](TurnNode_ChildView.md).ActorDiedをOnActorDiedへ1回だけ購読する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加。このインスタンスはSetupで担当キャラが変わっても使い回されるため、購読はGameObject生成時の1回のみでよい)。いずれかが見つからない場合はエラーログを出す。
- SpawnInitial内のforループ、およびShiftRemainingAndSpawnNewest内の末尾ノード生成箇所から呼ばれる。
- 引数
  - node: 生成するノードに紐づけるTurnNode(手番キャラクターと順序を表す値オブジェクト)
  - position: そのノードの配置先座標(Inspectorで設定された`_slotPositions[i]`、または新規スポーン時は`_spawnPosition`)
