---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/EnemyStatus_ParentView.cs
---

# EnemyStatus_ParentView

## 概要
- EnemyStatus_ViewModel.Enemiesを元に、敵情報パネル(名前+ID+HPバー)を初期化時に1回だけ生成するMonoBehaviour。各パネルは敵の3Dオブジェクトの頭上に追従表示する。
- 配置(FieldCharacter_ParentView)が完了するまで敵の実体Transformが存在しないため、追従先の設定と表示切り替えは[BattleIntro_ViewModel](BattleIntro_ViewModel.md).IsIntroFinishedがtrueになった後にまとめて行う。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。fieldCharacterParentViewをフィールドに保持し、viewModel.Enemiesの各要素についてCreateNodeでパネルを生成して`_childViews`に追加、battleIntroViewModel.IsIntroFinishedをOnIntroFinishedで購読する。さらに、hpStopperReleaseNoticeState.OnNoticeRequestedをRefreshStopperLinesで購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [EnemyStatus_ViewModel](EnemyStatus_ViewModel.md)(表示対象の敵一覧Enemiesを持つ)がDIされる
  - battleIntroViewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(戦闘開始演出の完了状態IsIntroFinishedを持つ)がDIされる
  - fieldCharacterParentView: FieldCharacter_ParentView(配置済み敵オブジェクトのTransform一覧EnemyTransformsを持つ)がDIされる
  - hpStopperReleaseNoticeState: [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)(いずれかの敵のHPストッパー発動・解除が確定したタイミングで発火するOnNoticeRequestedを持つ)がDIされる

### RefreshStopperLines
- private。`_childViews`を走査し、各[EnemyStatus_ChildView](EnemyStatus_ChildView.md).RefreshStopperLineを呼ぶ。
- Construct内で購読したhpStopperReleaseNoticeState.OnNoticeRequestedが発火するたびに呼ばれる。CommitPendingReleasesは通知要求より前に全キャラクターへ反映済みのため、解除された当人以外の敵の表示更新もこの1回で正しく行える。
- 引数
  - なし

### OnIntroFinished
- private。isFinishedがfalseなら何もしない。trueの場合、`_fieldCharacterParentView.EnemyTransforms`の件数を`_childViews`と照合し(不足していればエラーログで打ち切り)、各[EnemyStatus_ChildView](EnemyStatus_ChildView.md)にSetTrackingTargetで追従先・キャンバス・カメラ・頭上オフセットを設定してから、`_canvasGroup`を表示状態に切り替える。
- Construct内で購読したbattleIntroViewModel.IsIntroFinishedの値が変化するたびに呼ばれる(実質、戦闘開始演出完了時の1回のみ想定)。
- 引数
  - isFinished: 戦闘開始演出(FieldCharacter_ParentViewによる配置)が完了したかどうか

### CreateNode
- private。`_nodePrefab`を`_nodeRoot`配下にInstantiateし、[EnemyStatus_ChildView](EnemyStatus_ChildView.md)コンポーネントを取得してSetup(enemy)を呼んで返す。見つからない場合はエラーログを出す。
- Construct内のforeachループから、viewModel.Enemiesの要素数分繰り返し呼ばれる。
- 引数
  - enemy: 生成するパネルに紐づける敵のCharacterStatus
