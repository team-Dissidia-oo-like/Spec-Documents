---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/FieldCharacter_ParentView.cs
---

# FieldCharacter_ParentView

## 概要
- 戦闘開始時の味方/敵の出現演出全体をオーケストレーションするMonoBehaviour。味方はカメラに映らない座標から出現位置へ移動する入場演出、敵は[BattleIntroCamera_View](BattleIntroCamera_View.md)によるカメラズームに合わせて出現する演出をそれぞれ`Construct`から起動する非同期処理として実行し、完了したら`BattleIntro_ViewModel.NotifyIntroFinished()`を呼ぶ。
- 生成した敵オブジェクトのTransformは`EnemyTransforms`として公開し、EnemyStatus_ParentViewが頭上UIの追従先として参照する。また、CharacterStatusから対応する配置済みTransformを解決する`TryGetTransform`を公開し、DamagePopup_ParentViewがダメージポップアップの表示位置解決に、[BattleMenu_ParentView](BattleMenu_ParentView.md)がターゲットカーソルの追従先解決に使う(いずれも味方・敵いずれのCharacterStatusでも解決できる。No.130でBattleMenu_ParentViewからの利用を追加)。これらは演出完了(`IsIntroFinished`)後にのみ呼ばれる前提のため、敵の実体を演出後半までInstantiateしなくても問題ない。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`_allySlotPositions`/`_enemySlotPositions`の件数がviewModel.AllyCount/EnemyCountに対して不足していればエラーログを出して打ち切る。十分な件数があれば、味方分の仮オブジェクトをカメラに映らない開始位置(`_allyEntryOffset`だけスロット位置からずらした座標)へInstantiateし、`PlayIntroAsync()`を`UniTaskVoid`として起動する(呼び出し自体はawaitしない)。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(配置すべき味方/敵の人数AllyCount/EnemyCount、完了通知メソッドNotifyIntroFinishedを持つ)がDIされる
  - introCamera: [BattleIntroCamera_View](BattleIntroCamera_View.md)(敵の出現に合わせたカメラズーム・引き・復帰を担当)がDIされる

### PlayIntroAsync
- private。`PlayAllyEntryAsync` → `PlayEnemyEntryAsync`の順にawaitし、両方完了したら`viewModel.NotifyIntroFinished()`を呼ぶ。演出全体の進行順序を1箇所にまとめる役割を持つ。
- Constructの最後で`UniTaskVoid`として起動される(1回のみ)。
- 引数
  - なし

### PlayAllyEntryAsync
- private。生成済みの味方オブジェクト(`_allyTransforms`)ごとに、対応する`EntryMotion_ChildView.PlayJumpIn()`を発火(完了を待たない)しつつ、DOTweenでスロット位置(`_allySlotPositions[i]`)へ`_allyEntryDuration`秒かけて移動させる。全員分の移動Tweenの完了を`UniTask.WhenAll`で待つ。
- `PlayIntroAsync`の最初のフェーズとして呼ばれる。
- 引数
  - なし

### PlayEnemyEntryAsync
- private。`_introCamera.ZoomToEnemyAsync(敵0番目のワールド座標)`を待ってから、敵の仮オブジェクトを`CreateNode`で全員同時にInstantiateする(このタイミングで初めて`_enemyTransforms`が埋まる)。続けて`_introCamera.PullBackAsync()`を待ち、生成済みの敵全員の`EntryMotion_ChildView.PlayRoarAsync()`を`UniTask.WhenAll`で並列に待ち、最後に`_introCamera.ReturnToDefaultAsync()`を待つ。
- `PlayIntroAsync`の2番目のフェーズ(味方入場完了後)として呼ばれる。
- 引数
  - なし

### OnMotionRequested
- ActorIdから行為者のTeam/PartyIndexを引き、対応するModel子オブジェクトのAbilityMotion_ChildViewへ再生を委ねる。No.107での変更なし。あわせて`ShowAbilityNameAsync(request.AbilityName)`を起動し、アビリティ名ポップアップ(`AbilityNameObject`)を`_abilityNameUiRoot`配下の`_abilityNameAnchoredPosition`に表示する。
- `abilityMotionState.OnMotionRequested`の購読コールバックとして、Construct内で購読設定される。
- 引数
  - request: 行為者ID・モーションState名・アビリティ名を持つAbilityMotionRequest

### ShowStopperReleaseNoticeAsync
- private。HPストッパーが解除された際の通知メッセージを表示する。`_stopperReleaseNoticePrefab`を`_abilityNameUiRoot`配下にInstantiateし、`anchoredPosition`にアビリティ名ポップアップと同じ`_abilityNameAnchoredPosition`を設定して、[HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md).`Setup(message)`でメッセージを流し込む。`_stopperReleaseNoticeSeconds`秒待ってから破棄し、続けて`_stopperReleaseNoticeGapSeconds`秒待ってから[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`NotifyNoticeFinished()`を呼ぶ。
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`OnNoticeRequested`の購読コールバックから`UniTaskVoid`として起動される。購読はConstruct内で設定する。
- 表示先・表示位置はアビリティ名ポップアップと共通のフィールドを使い回すが、表示秒数は別フィールド(`_stopperReleaseNoticeSeconds`、既定値4.5)にしている。両者は演出としての意味が異なり、片方の秒数調整がもう片方に波及しないようにするため。
- `_stopperReleaseNoticeGapSeconds`(既定値1)は、複数体のストッパーが同時に解除された場合に、1件目のメッセージが消えてから2件目が表示され始めるまでの間隔。[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)側のキューは「`NotifyNoticeFinished`が呼ばれるまで次のメッセージを表示しない」という形で既に排他制御されている(表示中に別のメッセージが重なって出ることは元々無い)ため、この間隔を空けなければA→Bが間髪入れずに切り替わってしまい、切り替わったこと自体が視認しづらくなる。それを避けるための「間」として追加した(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで指摘)。
- 最後のメッセージの表示後にも同じ`_stopperReleaseNoticeGapSeconds`が入る(次のメッセージが無いことをこのメソッド自身は判定できないため)。結果として[BattleLoop](BattleLoop.md)の待機がその分だけ延びるが、通知演出全体の締めくくりとして不自然な長さではないため許容している。
- `AbilityNameObject`側の`ShowAbilityNameAsync`が持つ「表示中に次が来たら前回のインスタンスを即破棄する」という重複防止処理はこちらには無い。[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)のキューが「表示完了(`NotifyNoticeFinished`)まで次を発火しない」ことを保証しているため、このメソッドが多重に起動されること自体が無い。
- 完了通知を必ず呼ぶ点が重要で、これを呼ばないと[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`IsPlaying`が`true`のままになり、[BattleLoop](BattleLoop.md)がターンを終了できず戦闘が停止する。
- 引数
  - message: 表示するメッセージ([EnemyDataAsset](EnemyDataAsset.md).`HpStopper.ReleaseMessage`由来)

### CreateNode
- private。prefabを`_nodeRoot`配下にInstantiateし、そのtransform.localPositionにpositionを設定して、生成したtransformを返す。No.107での変更なし(呼び出しタイミングのみ、味方はConstruct内即時・敵はPlayEnemyEntryAsync内に変更)。
- 味方の初期Instantiate(Construct内)、および`PlayEnemyEntryAsync`内の敵Instantiateから呼ばれる。
- 引数
  - prefab: 生成する仮オブジェクトのプレハブ(`_allyNodePrefab`または`_enemyNodePrefab`)
  - position: Inspectorで設定されたそのインデックスに対応するローカル座標(`_allySlotPositions[i]`または`_enemySlotPositions[i]`)

### TryGetTransform
- public。引数のcharacter.Teamに応じて`_enemyTransforms`/`_allyTransforms`のどちらを見るかを決め、character.PartyIndexに対応する要素があればtransformへ出力してtrueを返す。範囲外ならfalseを返す(`FieldCharacter_ParentView.cs:96-107`)。No.107での変更なし。
- OnMotionRequested(行為者のTransform解決)、DamagePopup_ParentView.SpawnPopup(被弾したキャラクターのTransform解決)、[BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursor(選択中の敵ターゲットのTransform解決、No.130で追加)から呼ばれる。いずれもBattleLoop開始後(=演出完了後)にのみ呼ばれるため、敵の実体InstantiateがPlayEnemyEntryAsyncまで遅延していても問題ない。
- 引数
  - character: Transformを解決したいCharacterStatus(味方・敵いずれも可)

## 用途
`BattleLifetimeScope`がシーン上のインスタンスをDIコンテナに登録し(`RegisterComponentInHierarchy<FieldCharacter_ParentView>()`)、`BattleInitializer`のエントリーポイント初期化時にDI解決される。

## 協働クラス
- [BattleIntro_ViewModel](BattleIntro_ViewModel.md) — 配置すべき人数の取得元、完了通知の送信先
- [BattleIntroCamera_View](BattleIntroCamera_View.md) — 敵出現に合わせたカメラズーム・引き・復帰の委譲先(No.107で追加)
- [AbilityMotionState](AbilityMotionState.md) — アビリティモーション再生要求の購読元
- [BattleMemberManager](BattleMemberManager.md) — 行為者CharacterStatusの解決元
- [EnemyStatus_ParentView](EnemyStatus_ParentView.md) — `EnemyTransforms`を頭上UIの追従先として参照
- [DamagePopup_ParentView](DamagePopup_ParentView.md) / [BattleMenu_ParentView](BattleMenu_ParentView.md) — `TryGetTransform`でキャラクターのTransformを解決
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md) — HPストッパー解除通知の表示要求元。表示完了後に`NotifyNoticeFinished`を呼び返す
- [HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md) — 生成する通知プレハブに貼られているView。`Setup`でメッセージを渡す
