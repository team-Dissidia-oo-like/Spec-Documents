---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/EnemyStatus_ParentView.cs
---

# EnemyStatus_ParentView

## 概要
- EnemyStatus_ViewModel.Enemiesを元に、敵情報パネル(名前+ID+HPバー)を初期化時に1回だけ生成するMonoBehaviour。各パネルは敵の3Dオブジェクトの頭上に追従表示する。
- 配置(FieldCharacter_ParentView)が完了するまで敵の実体Transformが存在しないため、追従先の設定と表示切り替えはBattleIntro_ViewModel.IsIntroFinishedがtrueになった後にまとめて行う。
- **本チケットでの変更点**: ダメージポップアップ機能(DamagePopup_ParentView)が敵のステータスパネル座標を外部から引けるよう、`GetChildViewTransform`を追加する(生成済みEnemyStatus_ChildViewを保持する`_childViews`は既存)。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。fieldCharacterParentViewをフィールドに保持し、viewModel.Enemiesの各要素についてCreateNodeでパネルを生成して`_childViews`に追加、最後にbattleIntroViewModel.IsIntroFinishedをOnIntroFinishedで購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: EnemyStatus_ViewModel(表示対象の敵一覧Enemiesを持つ)がDIされる
  - battleIntroViewModel: BattleIntro_ViewModel(戦闘開始演出の完了状態IsIntroFinishedを持つ)がDIされる
  - fieldCharacterParentView: FieldCharacter_ParentView(配置済み敵オブジェクトのTransform一覧EnemyTransformsを持つ)がDIされる

### OnIntroFinished
- private。isFinishedがfalseなら何もしない。trueの場合、`_fieldCharacterParentView.EnemyTransforms`の件数を`_childViews`と照合し(不足していればエラーログで打ち切り)、各EnemyStatus_ChildViewにSetTrackingTargetで追従先・キャンバス・カメラ・頭上オフセットを設定してから、`_canvasGroup`を表示状態に切り替える。
- Construct内で購読したbattleIntroViewModel.IsIntroFinishedの値が変化するたびに呼ばれる(実質、戦闘開始演出完了時の1回のみ想定)。
- 引数
  - isFinished: 戦闘開始演出(FieldCharacter_ParentViewによる配置)が完了したかどうか

### CreateNode
- private。`_nodePrefab`を`_nodeRoot`配下にInstantiateし、EnemyStatus_ChildViewコンポーネントを取得してSetup(enemy)を呼んで返す。見つからない場合はエラーログを出す。
- Construct内のforeachループから、viewModel.Enemiesの要素数分繰り返し呼ばれる。
- 引数
  - enemy: 生成するパネルに紐づける敵のCharacterStatus

### GetChildViewTransform(新規)
- public。引数のcharacter.PartyIndexに対応する`_childViews`の要素を取得し、そのRectTransformを返す。このRectTransformはLateUpdateで敵の頭上を毎フレーム追従しているため、ここの子として生成された要素は自動的に同じ動きに追従する。
- DamagePopup_ParentViewが、敵が被弾したときにダメージポップアップの生成先(親Transform)を決めるために呼ぶ。
- 引数
  - character: ダメージを受けた敵のCharacterStatus

## 未実装として残っている部分
- 本ファイル作成時点では設計段階(設計チケット)。`GetChildViewTransform`は未実装。実装チケット完了後、実際のコード(ファイル:行番号)に合わせて更新する。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
