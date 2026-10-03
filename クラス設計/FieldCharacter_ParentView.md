---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/FieldCharacter_ParentView.cs
---

# FieldCharacter_ParentView

## 概要
- 戦闘開始時の味方/敵の出現演出を仲介するMonoBehaviour。演出の進行(カメラの切り替え・各フェーズの発火タイミング・全体の尺)はシーン上の`BattleIntroDirector`が持つTimelineが握るため、このクラス自身はシーケンスを組み立てない。Timeline上のSignal Emitterから呼ばれる受け口として、コード側でしか実現できない処理(キャラクターのInstantiate・入場移動・モーション再生・完了通知)だけを担当する。
- `Construct`は味方を入場開始位置へ生成し、`_introDirector.Play()`でTimelineの再生を始めるところまでで終わる。以降の進行はすべて4つのシグナル受け口(`OnAllyEntrySignal` / `OnEnemySpawnSignal` / `OnEnemyRoarSignal` / `OnIntroFinishedSignal`)が駆動する。シグナルとメソッドの対応付けは`BattleIntroDirector`にアタッチした`SignalReceiver`のUnityEventとしてInspectorで配線する。
- 生成した敵オブジェクトのTransformは`EnemyTransforms`として公開し、[EnemyStatus_ParentView](EnemyStatus_ParentView.md)が頭上UIの追従先として参照する。また、CharacterStatusから対応する配置済みTransformを解決する`TryGetTransform`を公開し、DamagePopup_ParentViewがダメージポップアップの表示位置解決に、[BattleMenu_ParentView](BattleMenu_ParentView.md)がターゲットカーソルの追従先解決に使う(いずれも味方・敵いずれのCharacterStatusでも解決できる)。これらは演出完了(`IsIntroFinished`)後にのみ呼ばれる前提のため、敵の実体を`EnemySpawn`シグナルまでInstantiateしなくても問題ない。
- 出現演出とは別に、`AbilityMotionState.OnMotionRequested`を購読して行為者のモーション再生をAbilityMotion_ChildViewへ仲介し、あわせてアビリティ名ポップアップを表示する。[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)`.OnNoticeRequested`も購読し、HPストッパー解除通知の表示を担う。

## フィールド/プロパティ
- `_nodeRoot : Transform` — 生成したキャラクターの親。スロット位置はこのTransform基準のローカル座標で指定する。
- `_allyNodePrefab : GameObject` / `_enemyNodePrefab : GameObject` — 味方/敵のモデルプレハブ。敵は単一参照のため、敵が何体いても同じモデルで生成される。
- `_allySlotPositions : List<Vector3>` / `_enemySlotPositions : List<Vector3>` — index 0 = PartyIndex最小。`_nodeRoot`基準のローカル座標。
- `_allyEntryOffset : Vector3` — 味方の入場開始位置。スロット位置からこのオフセット分ずらした、カメラに映らない座標に生成する。
- `_allyEntryDuration : float` — 入場開始位置からスロット位置まで移動しきるのにかける秒数(既定1)。
- `_introDirector : PlayableDirector` — 戦闘開始演出のTimeline。`Play On Awake`は無効にしておき、再生開始はこのクラスが行う。
- `EnemyTransforms : IReadOnlyList<Transform>` — 生成済みの敵オブジェクト(PartyIndex順)。`EnemySpawn`シグナルまで空。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`_allySlotPositions`/`_enemySlotPositions`の件数がAllyCount/EnemyCountに対して不足している場合、および`_introDirector`が未設定の場合はエラーログを出して打ち切る(`FieldCharacter_ParentView.cs:62-76`)。条件が揃っていれば味方分のオブジェクトを「スロット位置−`_allyEntryOffset`」へInstantiateし、`_introDirector.Play()`でTimelineを開始する。最後にアビリティモーション要求とHPストッパー解除通知の購読を設定する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(配置すべき人数AllyCount/EnemyCount、完了通知メソッドNotifyIntroFinishedを持つ)がDIされる
  - battleMemberManager: 行為者CharacterStatusの解決元がDIされる
  - abilityMotionState: アビリティモーション再生要求の購読元がDIされる
  - hpStopperReleaseNoticeState: HPストッパー解除通知の購読元がDIされる

### OnAllyEntrySignal
- public。Timeline上の`AllyEntry`シグナルから呼ばれる。生成済みの味方ごとに`EntryMotion_ChildView.PlayJumpIn()`でモーションを再生し、同時に`DOLocalMove`でスロット位置へ`_allyEntryDuration`秒かけて移動させる(`FieldCharacter_ParentView.cs:95-109`)。完了は待たず、次のフェーズへ進むタイミングはTimeline上のシグナル位置が決める。
- 移動対象は**キャラクターのルートTransform**で、`EntryMotion_ChildView`が乗っている子のModelオブジェクトではない。子を動かすと`TryGetTransform`やダメージポップアップが参照するルートの座標とずれるため。
- 引数
  - なし

### OnEnemySpawnSignal
- public。Timeline上の`EnemySpawn`シグナルから呼ばれる。敵をスロット位置にInstantiateし、`_enemyTransforms`を埋める(`FieldCharacter_ParentView.cs:113-121`)。カメラが敵の位置へズームし切ったタイミングで発火させる想定。
- 冒頭で`_enemyTransforms.Count > 0`なら即returnする。Timelineのループや再再生でシグナルが二重に発火した場合に敵が重複生成されるのを防ぐためのガード。
- 引数
  - なし

### OnEnemyRoarSignal
- public。Timeline上の`EnemyRoar`シグナルから呼ばれる。生成済みの敵全員の`EntryMotion_ChildView.PlayRoar()`を呼ぶ(`FieldCharacter_ParentView.cs:124-133`)。`EntryMotion_ChildView`を持たない敵はスキップする。
- 引数
  - なし

### OnIntroFinishedSignal
- public。Timeline上の`IntroFinished`シグナルから呼ばれ、`viewModel.NotifyIntroFinished()`を呼ぶ(`FieldCharacter_ParentView.cs:136-139`)。戦闘開始(UI表示・ターン進行)はこの通知を起点に始まるため、Timeline上でこのシグナルを置く位置が実質的な「演出の終わり」になる。
- 引数
  - なし

### OnMotionRequested
- ActorIdから行為者のTeam/PartyIndexを引き、対応するModel子オブジェクトのAbilityMotion_ChildViewへ再生を委ねる。あわせて`ShowAbilityNameAsync(request.AbilityName)`を起動し、アビリティ名ポップアップ(`AbilityNameObject`)を`_abilityNameUiRoot`配下の`_abilityNameAnchoredPosition`に表示する。
- `abilityMotionState.OnMotionRequested`の購読コールバックとして、Construct内で購読設定される。
- 引数
  - request: 行為者ID・モーションState名・アビリティ名を持つAbilityMotionRequest

### ShowStopperReleaseNoticeAsync
- private。HPストッパーが解除された際の通知メッセージを表示する。`_stopperReleaseNoticePrefab`を`_abilityNameUiRoot`配下にInstantiateし、`anchoredPosition`にアビリティ名ポップアップと同じ`_abilityNameAnchoredPosition`を設定して、[HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md).`Setup(message)`でメッセージを流し込む。`_stopperReleaseNoticeSeconds`秒待ってから破棄し、続けて`_stopperReleaseNoticeGapSeconds`秒待ってから[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`NotifyNoticeFinished()`を呼ぶ。
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`OnNoticeRequested`の購読コールバックから`UniTaskVoid`として起動される。購読はConstruct内で設定する。
- 表示先・表示位置はアビリティ名ポップアップと共通のフィールドを使い回すが、表示秒数は別フィールド(`_stopperReleaseNoticeSeconds`、既定値4.5)にしている。両者は演出としての意味が異なり、片方の秒数調整がもう片方に波及しないようにするため。
- `_stopperReleaseNoticeGapSeconds`(既定値1)は、複数体のストッパーが同時に解除された場合に、1件目のメッセージが消えてから2件目が表示され始めるまでの間隔。[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)側のキューは「`NotifyNoticeFinished`が呼ばれるまで次のメッセージを表示しない」という形で既に排他制御されているため、この間隔を空けなければA→Bが間髪入れずに切り替わってしまい、切り替わったこと自体が視認しづらくなる。
- 完了通知を必ず呼ぶ点が重要で、これを呼ばないと[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`IsPlaying`が`true`のままになり、[BattleLoop](BattleLoop.md)がターンを終了できず戦闘が停止する。
- 引数
  - message: 表示するメッセージ([EnemyDataAsset](EnemyDataAsset.md).`HpStopper.ReleaseMessage`由来)

### CreateNode
- private。prefabを`_nodeRoot`配下にInstantiateし、そのtransform.localPositionにpositionを設定して、生成したtransformを返す。回転には触らないため、プレハブのルートに持たせたモデルの向き補正はそのまま維持される。
- 味方の初期Instantiate(Construct内)、および`OnEnemySpawnSignal`内の敵Instantiateから呼ばれる。
- 引数
  - prefab: 生成するプレハブ(`_allyNodePrefab`または`_enemyNodePrefab`)
  - position: そのインデックスに対応するローカル座標

### TryGetTransform
- public。引数のcharacter.Teamに応じて`_enemyTransforms`/`_allyTransforms`のどちらを見るかを決め、character.PartyIndexに対応する要素があればtransformへ出力してtrueを返す。範囲外ならfalseを返す(`FieldCharacter_ParentView.cs:170-181`)。
- OnMotionRequested(行為者のTransform解決)、DamagePopup_ParentView.SpawnPopup(被弾したキャラクターのTransform解決)、[BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursor(選択中の敵ターゲットのTransform解決)から呼ばれる。いずれもBattleLoop開始後(=演出完了後)にのみ呼ばれるため、敵の実体Instantiateが`OnEnemySpawnSignal`まで遅延していても問題ない。
- 引数
  - character: Transformを解決したいCharacterStatus(味方・敵いずれも可)

## 用途
`BattleLifetimeScope`がシーン上のインスタンスをDIコンテナに登録し(`RegisterComponentInHierarchy<FieldCharacter_ParentView>()`)、`BattleInitializer`のエントリーポイント初期化時にDI解決される。

## 協働クラス
- [BattleIntro_ViewModel](BattleIntro_ViewModel.md) — 配置すべき人数の取得元、完了通知の送信先
- [EntryMotion_ChildView](EntryMotion_ChildView.md) — 入場・咆哮モーション再生の委譲先
- [AbilityMotionState](AbilityMotionState.md) — アビリティモーション再生要求の購読元
- [BattleMemberManager](BattleMemberManager.md) — 行為者CharacterStatusの解決元
- [EnemyStatus_ParentView](EnemyStatus_ParentView.md) — `EnemyTransforms`を頭上UIの追従先として参照
- [DamagePopup_ParentView](DamagePopup_ParentView.md) / [BattleMenu_ParentView](BattleMenu_ParentView.md) — `TryGetTransform`でキャラクターのTransformを解決
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md) — HPストッパー解除通知の表示要求元。表示完了後に`NotifyNoticeFinished`を呼び返す
- [HpStopperReleaseNotice_View](HpStopperReleaseNotice_View.md) — 生成する通知プレハブに貼られているView。`Setup`でメッセージを渡す
- `PlayableDirector` / `SignalReceiver`(Unity Timeline) — 演出の進行を担う。前者は`Play()`の呼び出し先、後者は各シグナル受け口の呼び出し元
