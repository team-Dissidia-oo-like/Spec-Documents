---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattleMenu_ParentView.cs
---

# BattleMenu_ParentView

## 概要
アビリティリストを、[BattleMenu_ViewModel](BattleMenu_ViewModel.md).`AbilitySelectElements`の値に合わせて表示/非表示(Instantiate/Destroy)するMonoBehaviour。要素数は「0件(非表示)」⇔「`actor.Abilities.Count`件(表示)」の2値でしか切り替わらない前提で、表示演出(スライドイン)/非表示演出(スライドアウト)のどちらかとして扱う。等速で動き、目的地に着いたら停止する。

非表示演出では、選択されたアビリティだけその場に残ってから一定時間後にスライドアウトし、それ以外は即座にスライドアウトする。選択状態(`SetSelected`)の一元管理、カーソル位置(`Focus`/`AbilityCursorIndex`)に応じたハイライト更新も担う。

No.130で、ターゲットカーソル([Target_ChildView](Target_ChildView.md)を1つだけInstantiate/Destroyする)を[FieldCharacter_ParentView](FieldCharacter_ParentView.md)経由で選択中の敵オブジェクトの位置に重ねて表示する処理を追加した。アビリティリストの表示/非表示(Instantiate/Destroy)と同じタイミングでカーソルもInstantiate/Destroyし、選択(`EnemyTargetCursorIndex`)が変わるたびに新しい座標へ`MoveTo`で位置合わせし直す(継続追従はしない)。`IsSelectingAlly`(アビリティ使用対象(味方)選択中)の間はカーソルを非表示にする。味方ターゲット選択(SingleAlly)自体に対応する表示は今回未実装。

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
- `_enemyTargetCursorPrefab : GameObject`(No.130で追加) — `Target_ChildView`をアタッチしたターゲットカーソル用プレハブ(アイコン・名前は使わないため、`_cursorRoot`のみを持つ構成でよい)。
- `_canvasRectTransform : RectTransform`(No.130で追加) — ターゲットカーソルのInstantiate先・位置計算に使うCanvasのRectTransform。
- `_worldCamera : Camera`(No.130で追加) — ワールド→スクリーン座標変換に使うカメラ。
- `_enemyTargetHeadOffset : Vector3`(No.130で追加) — 敵オブジェクトのワールド座標からのオフセット(カーソルを重ねる高さの調整用)。
- `_enemyTargetCursorInstance : Target_ChildView`(No.130で追加) — 現在生成中のターゲットカーソルインスタンス。アビリティリスト非表示中は`null`。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel`/`fieldCharacterParentView`をフィールドに保持し、`AbilitySelectElements`/`Focus`/`AbilityCursorIndex`の3つの`ReactiveProperty`をそれぞれ`UpdateAbilityElements`/`UpdateSelection`に、`EnemyTargetSelectElements`/`EnemyTargetCursorIndex`/`IsSelectingAlly`(No.130で追加)を`UpdateEnemyTargetCursor`に購読させる。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleMenu_ViewModel](BattleMenu_ViewModel.md)(アビリティ・ターゲット選択肢一覧やカーソル状態を持つ)がDIされる。
  - fieldCharacterParentView: [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(選択中の敵ターゲットに対応するTransformを`TryGetTransform`で解決できる)がDIされる(No.130で追加)。

### UpdateSelection
- private。`_viewModel.Focus.CurrentValue`がAbilityFocusかどうかと、`AbilityCursorIndex.CurrentValue`を見て、`_abilityInstances`全項目の`SetSelected`を毎回塗り直す。差分更新のたびに選択中の要素が入れ替わっている可能性があるため、個別追跡はしない。
- `Construct`内で購読した`Focus`/`AbilityCursorIndex`の変化時、および`ShowAbilityElements`/`HideAbilityElements`内の生成完了直後に呼ばれる。
- 引数
  - なし(`_viewModel`の現在値を直接参照する)。

### UpdateAbilityElements
- private。`elements`が0件なら`HideAbilityElements`へ、`_abilityInstances`が空(初回表示)なら`ShowAbilityElements`へ処理を委譲する。それ以外(表示中の中身差し替え、現状は発生しない想定)は演出無しで各要素の`Setup`を呼び直すだけに留める。
- `Construct`内で購読した`viewModel.AbilitySelectElements`の値が変化するたびに呼ばれる。
- 引数
  - elements: [BattleMenu_ViewModel](BattleMenu_ViewModel.md).`AbilitySelectElements`の最新値(表示すべきアビリティ選択肢のリスト。0件のときは非表示を意味する)。

### ShowAbilityElements
- private。`elements`分だけ`CreateAbilityChildView`でパネルを生成し、各パネルを本来位置+`_slideOffset`から`DOAnchorPos`で本来位置へスライドインさせる`DOTween.Sequence`を組み立てる。完了後に`UpdateSelection`を呼ぶ。No.130で、完了後に`_enemyTargetCursorPrefab`を`_canvasRectTransform`配下にInstantiateして`_enemyTargetCursorInstance`に保持し、`SetSelected(true)`を呼んでから`UpdateEnemyTargetCursor`で初期位置に合わせる処理を追加した。
- `UpdateAbilityElements`から、`_abilityInstances`が空の状態で`elements`が1件以上来たときに呼ばれる。
- 引数
  - elements: 新規に表示するアビリティ選択肢のリスト。

### HideAbilityElements
- private。`_abilityInstances`を退避してクリアし、`viewModel.LastConfirmedAbility`と同一のインスタンスがあれば選択済みとみなして`NotifyAbilityMenuHidden(false)`を呼ぶ。各インスタンスについて選択済みか否かで`SetSelected`し、`HideInstance`で退場させる。No.130で、`_enemyTargetCursorInstance`が存在すれば`Destroy`して`null`に戻す処理を追加した(アビリティリストのようなスライドアウト演出はせず即座に破棄する)。
- `UpdateAbilityElements`から、`elements`が0件になったときに呼ばれる。
- 引数
  - なし(`_viewModel.LastConfirmedAbility`と`_abilityInstances`を直接参照する)。

### UpdateEnemyTargetCursor(No.130で追加)
- private。`_enemyTargetCursorInstance`が`null`(アビリティリスト非表示中でまだ生成されていない)なら何もせず終了する。`viewModel.IsSelectingAlly.CurrentValue`がtrue(アビリティ使用対象(味方)選択中)の場合は`_enemyTargetCursorInstance.gameObject.SetActive(false)`にして終了する。
- それ以外の場合、`_enemyTargetCursorInstance.gameObject.SetActive(true)`にした上で、`viewModel.EnemyTargetSelectElements.CurrentValue`から`viewModel.EnemyTargetCursorIndex.CurrentValue`と`Index`が一致する要素を検索し、対応する`Target`(選択中の敵の`CharacterStatus`)を取得する。`_fieldCharacterParentView.TryGetTransform(target, out var transform)`が失敗した場合はエラーログを出して終了する。成功した場合は`_enemyTargetCursorInstance.MoveTo(transform.position + _enemyTargetHeadOffset, _worldCamera, _canvasRectTransform)`を呼び、選択が変わった瞬間だけ位置を更新する(継続的な追従はしない)。
- `Construct`内で購読した`viewModel.EnemyTargetSelectElements`/`EnemyTargetCursorIndex`/`IsSelectingAlly`のいずれかが変化するたび、および`ShowAbilityElements`完了後に呼ばれる。
- 引数
  - なし(`_viewModel`の現在値と`_fieldCharacterParentView`を直接参照する)。

### HideInstance
- private。対象インスタンスを`delay`秒待ってから本来位置+`_slideOffset`へ`DOAnchorPos`でスライドアウトさせ、完了時にDestroyする。`isSelected`の場合は退場完了のタイミングで`NotifyAbilityMenuHidden(true)`を呼ぶ。
- `HideAbilityElements`内のforループから、退避した各インスタンスに対して1回ずつ呼ばれる。
- 引数
  - instance: 退場させる対象の[AbilitySelect_ChildView](AbilitySelect_ChildView.md)。
  - index: そのインスタンスの元々のインデックス(`_abilityPositions`から基準座標を引くために使う)。
  - delay: 退場開始までの待機秒数。選択済みインスタンスは`_selectedAbilityHideDelay`、それ以外は0。
  - isSelected: 選択されていたアビリティかどうか(退場完了時の通知要否を判定する)。

### CreateAbilityChildView
- private。`_abilityElementPrefab`を`_abilityListRoot`配下にInstantiateし、`AbilitySelect_ChildView`コンポーネントを取得して返す。見つからない場合はエラーログを出す。
- `ShowAbilityElements`内のforループから、生成するアビリティの件数分繰り返し呼ばれる。
- 引数
  - なし

## 協働クラス
- [BattleMenu_ViewModel](BattleMenu_ViewModel.md) — 表示元データ(`AbilitySelectElements`/`EnemyTargetSelectElements`/`Focus`/`AbilityCursorIndex`/`EnemyTargetCursorIndex`/`IsSelectingAlly`/`LastConfirmedAbility`)の供給元。
- [AbilitySelect_ChildView](AbilitySelect_ChildView.md) — 生成・`Setup`/`SetSelected`呼び出し対象。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(No.130で追加) — 選択中の敵ターゲットに対応するTransformの解決元(`TryGetTransform`)。
- [Target_ChildView](Target_ChildView.md)(No.130で追加) — 生成・`SetSelected`/`MoveTo`呼び出し対象。
