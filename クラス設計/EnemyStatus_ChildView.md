---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/EnemyStatus_ChildView.cs
---

# EnemyStatus_ChildView

## 概要
- 敵情報パネルの1要素として、名前・アルファベットID画像・HPバーを初期化し、CurrentHpの変動に合わせてHP割合(%)のみを更新する(実数値は非開示の仕様のため表示しない)。
- 追従先(敵の3Dオブジェクト)のワールド座標を[WorldToCanvasUtility](WorldToCanvasUtility.md)でCanvasのローカル座標に変換し、頭上追従表示を実現する。敵オブジェクト・カメラとも戦闘中にワールド座標が変化しない前提のため、座標変換はSetTrackingTarget呼び出し時に1回だけ行う。ただし変換結果はカメラの解像度(pixelWidth/pixelHeight)にも依存するため、LateUpdateで解像度の変化だけを毎フレーム監視し、実際に変化した場合のみ再計算する([No.121](https://app.notion.com/p/3ce5414bc8b781699045cef1af11b429))。
- [EnemyStatus_ParentView](EnemyStatus_ParentView.md)が戦闘開始時に1回だけ生成・Setupし、戦闘開始演出完了後にSetTrackingTargetで追従先を割り当てられる末端の描画担当。
- HPバー上に、[CharacterStatus](CharacterStatus.md)が持つ[HpStopper](HpStopper.md)各段のStopHp位置を示す区切り線(`_stopperLinePrefab`、StoperLine)を表示する。検証時のフィードバックで追加された([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

## 各メソッドの解説

### Awake
- 自身のRectTransformをキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### Setup
- CharacterStatusを受け取り、名前テキスト・アルファベットID画像・HPスライダーの最大値を初期化し、CurrentHpの変化購読を開始する。最後にCreateStopperLinesを呼ぶ。
- EnemyStatus_ParentViewのCreateNodeから、戦闘開始時に敵キャラクター1体につき1回だけ呼ばれる。
- 引数
  - character: 表示対象の敵キャラクターのCharacterStatus(EnemyStatus_ViewModel.Enemiesの1件)

### CreateStopperLines
- private。`_stopperLinePrefab`が未設定なら何もしない。設定されている全段(`character.HpStopper` + `character.HpStopperQueue`の残り全段)ぶん、`StopHp / MaxHp`の割合の位置(`anchorMin.x`/`anchorMax.x`を`normalizedX`に設定)へ`_stopperLinePrefab`をInstantiateし、生成先は`_stopperLineParent`(`_hpSlider`のBackground、Fillと同じ階層)。生成した区切り線と対応する段の組を`_stopperLines`へ保持する。
- この時点(戦闘開始前のSetup呼び出し時)ではまだどの段も解除されていないため、ここで全段ぶん一度だけ生成すれば以降は生成し直す必要が無い(各区切り線は固有のStopHp値の位置に固定表示され、位置を動かすことは無い)。
- Setupの末尾で1回だけ呼ばれる。
- 引数
  - なし

### RefreshStopperLine
- public。`_stopperLines`を走査し、対応する段が`IsReleased`(解除確定済み)になっているものだけを破棄してリストから取り除く。各区切り線は固有のStopHp値の位置に固定なので、解除後に位置を動かす必要は無く「対応する段が解除されたら消す」だけでよい。
- CurrentHpの変動だけでは解除確定のタイミングを検知できない(HPが変化しないまま確定することがあるため)ため、[EnemyStatus_ParentView](EnemyStatus_ParentView.md)が[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).OnNoticeRequested(=いずれかの敵のストッパー発動・解除が確定したタイミング)のたびに全敵ぶん呼び出す。
- 引数
  - なし

### SetTrackingTarget
- 頭上表示の追従先(敵3Dオブジェクトのtransform)・追従計算に使うCanvasのRectTransform・カメラ・オフセットをフィールドに設定した上で、UpdateTrackingPositionを呼び座標変換を1回実行する。設定されるまでLateUpdateでの追従処理は行われない。
- EnemyStatus_ParentViewのOnIntroFinishedから、戦闘開始演出(FieldCharacter_ParentViewによる敵オブジェクト配置)完了後に1回呼ばれる。
- 引数
  - target: FieldCharacter_ParentView.EnemyTransformsが提供する、対応する敵の3Dオブジェクトのtransform
  - canvasRectTransform: EnemyStatus_ParentViewの`_nodeRoot`(このパネルが属するCanvasのRectTransform)
  - worldCamera: Camera.main
  - headOffset: EnemyStatus_ParentViewの`_headOffset`(敵オブジェクトのワールド座標からの頭上オフセット)

### LateUpdate
- `_target`が未設定なら何もしない。設定済みの場合、`_worldCamera`の現在の解像度(pixelWidth/pixelHeight)を前回UpdateTrackingPosition実行時の値(`_lastCameraPixelWidth`/`_lastCameraPixelHeight`)と比較し、変化していなければ何もしない。変化していればUpdateTrackingPositionを呼び直す。
- Unityのライフサイクルにより毎フレーム自動的に呼ばれる。敵オブジェクト・カメラのワールド座標自体は戦闘中に変化しない前提のため、通常のフレームでは整数比較のみで完了し座標変換は行わない。
- 引数
  - なし

### UpdateTrackingPosition
- `_target.position + _headOffset`を`WorldToCanvasUtility.Convert`でCanvasローカル座標に変換して自身のanchoredPositionへ反映し、変換に使ったカメラの解像度を`_lastCameraPixelWidth`/`_lastCameraPixelHeight`へキャッシュする。
- SetTrackingTargetから初回設定時に1回、LateUpdateから解像度変化を検知した際に呼ばれる。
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
