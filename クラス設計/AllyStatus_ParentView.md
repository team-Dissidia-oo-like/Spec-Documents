---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/AllyStatus_ParentView.cs
---

# AllyStatus_ParentView

## 概要
- AllyStatus_ViewModel.Alliesを元に、味方情報パネル(アイコン+HPバー)のプレハブを、Inspectorで設定したスロット座標(`_slotPositions`)に沿って初期化時に1回だけ生成するMonoBehaviour。
- パーティ構成はバトル中不変のため、Turn_ParentViewのような動的な差し替え・シフトアニメーションは行わない。生成したパネルは[BattleIntro_ViewModel](BattleIntro_ViewModel.md).IsIntroFinishedがtrueになるまでCanvasGroup経由で非表示にしておき、戦闘開始演出の完了通知を受けて表示に切り替える。
- ダメージポップアップ機能(DamagePopup_ParentView)が味方のステータスパネル座標を外部から引けるよう、生成済みAllyStatus_ChildViewをPartyIndex順に保持する`_childViews`フィールドとGetChildViewTransformを持つ。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。viewModel.Alliesを取得し、`_slotPositions`の件数が不足していればエラーログを出して処理を打ち切る。十分な件数があれば、各味方についてCreateNodeでパネルを生成し、最後にbattleIntroViewModel.IsIntroFinishedをShowIfIntroFinishedで購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [AllyStatus_ViewModel](AllyStatus_ViewModel.md)(表示対象の味方一覧Alliesを持つ)がDIされる
  - battleIntroViewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(戦闘開始演出の完了状態IsIntroFinishedを持つ)がDIされる

### ShowIfIntroFinished
- private。isFinishedがfalseなら何もせず、trueのときだけ`_canvasGroup`のalpha/interactable/blocksRaycastsを表示状態に切り替える。
- Construct内で購読したbattleIntroViewModel.IsIntroFinishedの値が変化するたびに呼ばれる(実質、戦闘開始演出完了時の1回のみ想定)。
- 引数
  - isFinished: 戦闘開始演出(FieldCharacter_ParentViewによる配置)が完了したかどうか

### CreateNode
- private。`_nodePrefab`を`_nodeRoot`配下にInstantiateし、RectTransformにpositionを設定した上で、[AllyStatus_ChildView](AllyStatus_ChildView.md)コンポーネントを取得してSetup(ally)を呼ぶ。いずれかのコンポーネントが見つからない場合はエラーログを出す。
- Construct内のforループから、Alliesの要素数分繰り返し呼ばれる。
- 引数
  - ally: 生成するパネルに紐づける味方のCharacterStatus
  - position: Inspectorで設定された`_slotPositions[i]`(その味方の表示座標)

### GetChildViewTransform
- public。引数のcharacter.PartyIndexに対応する`_childViews`の要素を取得し、そのRectTransformを返す。`_childViews`はCreateNodeで生成したAllyStatus_ChildViewをPartyIndex順に保持するフィールド。
- DamagePopup_ParentViewが、味方が被弾したときにダメージポップアップの生成先(親Transform)を決めるために呼ぶ。
- 引数
  - character: ダメージを受けた味方のCharacterStatus
