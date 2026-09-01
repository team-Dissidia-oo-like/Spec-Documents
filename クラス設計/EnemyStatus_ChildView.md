---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/EnemyStatus_ChildView.cs
---

# EnemyStatus_ChildView

## 概要
- 敵情報パネルの1要素として、名前・アルファベットID画像・HPバーを初期化し、CurrentHpの変動に合わせてHP割合(%)のみを更新する(実数値は非開示の仕様のため表示しない)。
- LateUpdateで、追従先(敵の3Dオブジェクト)のワールド座標を[WorldToCanvasUtility](WorldToCanvasUtility.md)でCanvasのローカル座標に変換し続けることで、頭上追従表示を実現する。
- [EnemyStatus_ParentView](EnemyStatus_ParentView.md)が戦闘開始時に1回だけ生成・Setupし、戦闘開始演出完了後にSetTrackingTargetで追従先を割り当てられる末端の描画担当。

## 各メソッドの解説

### Awake
- 自身のRectTransformをキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### Setup
- CharacterStatusを受け取り、名前テキスト・アルファベットID画像・HPスライダーの最大値を初期化し、CurrentHpの変化購読を開始する。
- EnemyStatus_ParentViewのCreateNodeから、戦闘開始時に敵キャラクター1体につき1回だけ呼ばれる。
- 引数
  - character: 表示対象の敵キャラクターのCharacterStatus(EnemyStatus_ViewModel.Enemiesの1件)

### SetTrackingTarget
- 頭上表示の追従先(敵3Dオブジェクトのtransform)・追従計算に使うCanvasのRectTransform・カメラ・オフセットを設定する。設定されるまでLateUpdateでの追従処理は行われない。
- EnemyStatus_ParentViewのOnIntroFinishedから、戦闘開始演出(FieldCharacter_ParentViewによる敵オブジェクト配置)完了後に1回呼ばれる。
- 引数
  - target: FieldCharacter_ParentView.EnemyTransformsが提供する、対応する敵の3Dオブジェクトのtransform
  - canvasRectTransform: EnemyStatus_ParentViewの`_nodeRoot`(このパネルが属するCanvasのRectTransform)
  - worldCamera: Camera.main
  - headOffset: EnemyStatus_ParentViewの`_headOffset`(敵オブジェクトのワールド座標からの頭上オフセット)

### LateUpdate
- `_target`が設定されていれば、そのワールド座標(+`_headOffset`)を`WorldToCanvasUtility.Convert`でCanvasローカル座標に変換し、自身のanchoredPositionへ反映する。未設定の間は何もしない。
- Unityのライフサイクルにより毎フレーム自動的に呼ばれる。
- 引数
  - なし

### UpdateHp
- 現在HPを最大HPで割った割合をパーセント表記に丸めて算出し、スライダー値と数値テキストへ反映する。
- Setupで登録したcharacter.CurrentHp.Subscribeのコールバックとして、CurrentHpが変化するたび呼ばれる。
- 引数
  - currentHp: 変化後の現在HP値
  - maxHp: Setup時に確定したそのキャラクターの最大HP

### ResolveIdIcon
- PartyIndex(0始まり)を、あらかじめ用意したアルファベットID画像(A/B/C)のいずれかに変換するprivateなヘルパー。
- Setup内で、ID画像を設定する際に1回呼ばれる。
- 引数
  - partyIndex: character.PartyIndex(パーティ内の並び順)

## 未実装として残っている部分
`PartyIndex`(0始まり)をswitchでA/B/Cのアイコンにマッピングしており、3体を超える枠は一律Cアイコンにフォールバックする(ResolveIdIcon)。想定枠数は3のため通常到達しないが、敵が3体を超える構成(IDアイコンD以降)には未対応。
