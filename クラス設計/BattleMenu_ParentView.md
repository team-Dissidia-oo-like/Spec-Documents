---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattleMenu_ParentView.cs
---

# BattleMenu_ParentView

## 概要
アビリティリストを、[BattleMenu_ViewModel](BattleMenu_ViewModel.md).`AbilitySelectElements`の値に合わせて表示/非表示(Instantiate/Destroy)するMonoBehaviour。要素数は「0件(非表示)」⇔「`actor.Abilities.Count`件(表示)」の2値でしか切り替わらない前提で、表示演出(スライドイン)/非表示演出(スライドアウト)のどちらかとして扱う。等速で動き、目的地に着いたら停止する。

非表示演出では、選択されたアビリティだけその場に残ってから一定時間後にスライドアウトし、それ以外は即座にスライドアウトする。選択状態(`SetSelected`)の一元管理、カーソル位置(`AbilityCursorIndex`)に応じたハイライト更新も担う。

No.130/No.133で、ターゲットカーソルを[FieldCharacter_ParentView](FieldCharacter_ParentView.md)経由で選択中の敵オブジェクトの位置に重ねて表示する処理を追加した。アビリティリストのように候補ごとに複数生成する一覧ではなく、常にただ1つだけ存在する「今どこを選択しているか」を示す表示物のため、[Target_ChildView](Target_ChildView.md)はアビリティリストと違ってInstantiate/Destroyせず、シーンにあらかじめ1つだけ配置しておいたインスタンスをInspectorで参照し、`gameObject.SetActive(true/false)`で表示/非表示を切り替えるだけにした(候補一覧のリスト表示としての結線は今回対象外)。選択(`EnemyTargetCursorIndex`)が変わるたびに新しい座標へ`MoveTo`で位置合わせし直す(継続追従はしない)。

カーソルの表示/非表示は、`AbilitySelectElements`の空/非空ではなく、アビリティリストのスライドイン/スライドアウト**アニメーションの進行状況**(`_isAbilityMenuAnimationFinished`)で判定する(実装時の実機検証を経て確定)。表示はスライドイン完了時、非表示は選択されたアビリティのオブジェクトがスライドアウトを開始する瞬間(delay経過後の`OnStart`)。`IsSelectingAlly`(アビリティ使用対象(味方)選択中、State B)であっても非表示にはしない(ユーザーが入力可能な間は常にターゲットカーソルの表示・移動を有効にする方針のため)。味方ターゲット選択(SingleAlly)自体に対応する表示は今回未実装。

## フィールド/プロパティ
- `_abilityListRoot : Transform` — 生成した各パネルの親。
- `_abilityElementPrefab : GameObject` — `AbilitySelect_ChildView`をアタッチしたプレハブ。
- `_abilityPositions : List<Vector2>` — 各インデックスに対応する表示位置(anchoredPosition)一覧。
- `_slideOffset : Vector2` — 表示/非表示演出で、本来位置からどれだけずらした位置を開始/終了地点にするか。
- `_showDuration` / `_hideDuration : float` — スライドイン/スライドアウトの所要時間。
- `_selectedAbilityHideDelay : float` — 選択されたアビリティが、残り続けてからスライドアウトを始めるまでの待機時間(秒)。
- `_viewModel : BattleMenu_ViewModel` — `Construct`でDI注入される協働クラス。
- `_abilityInstances : List<AbilitySelect_ChildView>` — 現在表示中のインスタンス一覧。
- `_fieldCharacterParentView : FieldCharacter_ParentView`(No.130で追加) — `Construct`でDI注入される協働クラス。選択中の敵ターゲットに対応するTransformの解決に使う。
- `_enemyTargetCursor : Target_ChildView`(No.130で追加) — シーンにあらかじめ1つだけ配置しておいたターゲットカーソルのインスタンス(Inspectorで割り当て)。Instantiate/Destroyはせず、`SetActive`で表示/非表示を切り替える。
- `_canvasRectTransform : RectTransform`(No.130で追加) — ターゲットカーソルの位置計算に使うCanvasのRectTransform。
- `_worldCamera : Camera`(No.130で追加) — ワールド→スクリーン座標変換に使うカメラ。
- `_enemyTargetHeadOffset : Vector3`(No.130で追加) — 敵オブジェクトのワールド座標からのオフセット(カーソルを重ねる高さの調整用)。
- `_isAbilityMenuAnimationFinished : bool`(No.133で追加) — アビリティリストのスライドインアニメーションが完了しているかどうか。ターゲットカーソルの表示可否判定に使う。trueになるのはスライドイン完了時のみで、スライドアウト開始時に即falseへ戻す。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel`/`fieldCharacterParentView`をフィールドに保持し、`AbilitySelectElements`を`UpdateAbilityElements`に、`AbilityCursorIndex`を`UpdateSelection`に、`EnemyTargetSelectElements`/`EnemyTargetCursorIndex`(No.130で追加)を`UpdateEnemyTargetCursor`に購読させる(No.131以前は`Focus`も`UpdateSelection`に購読させていたが、Focus自体の廃止に伴い削除した)。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleMenu_ViewModel](BattleMenu_ViewModel.md)(アビリティ・ターゲット選択肢一覧やカーソル状態を持つ)がDIされる。
  - fieldCharacterParentView: [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(選択中の敵ターゲットに対応するTransformを`TryGetTransform`で解決できる)がDIされる(No.130で追加)。

### UpdateSelection
- private。`_viewModel.AbilityCursorIndex.CurrentValue`を見て、`_abilityInstances`全項目の`SetSelected`を毎回塗り直す。差分更新のたびに選択中の要素が入れ替わっている可能性があるため、個別追跡はしない(No.131でFocus参照を削除し、常にアビリティのみをハイライトする処理に単純化した)。
- `Construct`内で購読した`AbilityCursorIndex`の変化時、および`ShowAbilityElements`/`HideAbilityElements`内の生成完了直後に呼ばれる。
- 引数
  - なし(`_viewModel`の現在値を直接参照する)。

### UpdateAbilityElements
- private。`elements`が0件なら`HideAbilityElements`へ、`_abilityInstances`が空(初回表示)なら`ShowAbilityElements`へ処理を委譲する。それ以外(表示中の中身差し替え、現状は発生しない想定)は演出無しで各要素の`Setup`を呼び直すだけに留める。
- `Construct`内で購読した`viewModel.AbilitySelectElements`の値が変化するたびに呼ばれる。
- 引数
  - elements: [BattleMenu_ViewModel](BattleMenu_ViewModel.md).`AbilitySelectElements`の最新値(表示すべきアビリティ選択肢のリスト。0件のときは非表示を意味する)。

### ShowAbilityElements
- private。`elements`分だけ`CreateAbilityChildView`でパネルを生成し、各パネルを本来位置+`_slideOffset`から`DOAnchorPos`で本来位置へスライドインさせる`DOTween.Sequence`を組み立てる。`UpdateSelection`はスライドイン開始と同時に呼ぶが、No.133で、スライドイン`Sequence`の`OnComplete`で`_isAbilityMenuAnimationFinished`を`true`にしてから`UpdateEnemyTargetCursor`を呼ぶよう変更した(アニメーション完了前にターゲットカーソルが表示されてしまう不具合の修正)。
- `UpdateAbilityElements`から、`_abilityInstances`が空の状態で`elements`が1件以上来たときに呼ばれる。
- 引数
  - elements: 新規に表示するアビリティ選択肢のリスト。

### HideAbilityElements
- private。`_abilityInstances`を退避してクリアし、`viewModel.LastConfirmedAbility`と同一のインスタンスがあれば選択済みとみなして`NotifyAbilityMenuHidden(false)`を呼ぶ。各インスタンスについて選択済みか否かで`SetSelected`し、`HideInstance`で退場させる。選択されたインスタンスが無い場合(通常発生しない想定)のみ、待つ対象が無いため`HideEnemyTargetCursor`を即座に呼ぶ(No.133で追加。通常は選択されたインスタンスの`HideInstance`内`OnStart`で呼ばれる)。
- `UpdateAbilityElements`から、`elements`が0件になったときに呼ばれる。
- 引数
  - なし(`_viewModel.LastConfirmedAbility`と`_abilityInstances`を直接参照する)。

### UpdateEnemyTargetCursor(No.130で追加、No.133で判定条件を変更)
- private。`_isAbilityMenuAnimationFinished`が`false`(アビリティリストのスライドイン完了前、またはスライドアウト開始後)の場合は`_enemyTargetCursor.gameObject.SetActive(false)`にして終了する。
- それ以外の場合、`_enemyTargetCursor.gameObject.SetActive(true)`にした上で、`viewModel.EnemyTargetSelectElements.CurrentValue`から`viewModel.EnemyTargetCursorIndex.CurrentValue`と`Index`が一致する要素を検索し、対応する`Target`(選択中の敵の`CharacterStatus`)を取得する。`_fieldCharacterParentView.TryGetTransform(target, out var transform)`が失敗した場合はエラーログを出して終了する。成功した場合は`_enemyTargetCursor.MoveTo(transform.position + _enemyTargetHeadOffset, _worldCamera, _canvasRectTransform)`を呼び、選択が変わった瞬間だけ位置を更新する(継続的な追従はしない)。アビリティ使用対象(味方)選択中(State B、`IsSelectingAlly`)であっても非表示にはしない。
- `Construct`内で購読した`viewModel.EnemyTargetSelectElements`/`EnemyTargetCursorIndex`のいずれかが変化するたび、および`ShowAbilityElements`のスライドイン完了(`_isAbilityMenuAnimationFinished`が`true`になった直後)に呼ばれる。
- 引数
  - なし(`_viewModel`の現在値と`_fieldCharacterParentView`を直接参照する)。

### HideInstance
- private。対象インスタンスを`delay`秒待ってから本来位置+`_slideOffset`へ`DOAnchorPos`でスライドアウトさせる。`isSelected`の場合、delay経過後スライドが実際に始まる瞬間(`OnStart`)で`HideEnemyTargetCursor`を呼ぶ(No.133で追加。ターゲットカーソルの非表示タイミングを、選択されたアビリティのオブジェクトが画面外へ動き始める瞬間に合わせるための実機検証フィードバックによる調整)。退場完了時(`OnComplete`)にDestroyし、`isSelected`の場合は`NotifyAbilityMenuHidden(true)`を呼ぶ。
- `HideAbilityElements`内のforループから、退避した各インスタンスに対して1回ずつ呼ばれる。
- 引数
  - instance: 退場させる対象の[AbilitySelect_ChildView](AbilitySelect_ChildView.md)。
  - index: そのインスタンスの元々のインデックス(`_abilityPositions`から基準座標を引くために使う)。
  - delay: 退場開始までの待機秒数。選択済みインスタンスは`_selectedAbilityHideDelay`、それ以外は0。
  - isSelected: 選択されていたアビリティかどうか(退場開始・完了時の通知要否を判定する)。

### HideEnemyTargetCursor(No.133で追加)
- private。`_isAbilityMenuAnimationFinished`を`false`に戻し、`UpdateEnemyTargetCursor`を呼んでターゲットカーソルを非表示にする。
- `HideAbilityElements`(選択インスタンスが無い場合)、`HideInstance`(選択インスタンスのスライドアウト開始時、`OnStart`)から呼ばれる。
- 引数
  - なし

### CreateAbilityChildView
- private。`_abilityElementPrefab`を`_abilityListRoot`配下にInstantiateし、`AbilitySelect_ChildView`コンポーネントを取得して返す。見つからない場合はエラーログを出す。
- `ShowAbilityElements`内のforループから、生成するアビリティの件数分繰り返し呼ばれる。
- 引数
  - なし

## 協働クラス
- [BattleMenu_ViewModel](BattleMenu_ViewModel.md) — 表示元データ(`AbilitySelectElements`/`EnemyTargetSelectElements`/`AbilityCursorIndex`/`EnemyTargetCursorIndex`/`LastConfirmedAbility`)の供給元。
- [AbilitySelect_ChildView](AbilitySelect_ChildView.md) — 生成・`Setup`/`SetSelected`呼び出し対象。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(No.130で追加) — 選択中の敵ターゲットに対応するTransformの解決元(`TryGetTransform`)。
- [Target_ChildView](Target_ChildView.md)(No.130で追加) — `SetActive`/`MoveTo`呼び出し対象(Inspectorで割り当てたシーン上の単一インスタンス)。
