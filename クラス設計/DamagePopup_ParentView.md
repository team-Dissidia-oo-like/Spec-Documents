---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/DamagePopup_ParentView.cs
---

# DamagePopup_ParentView

## 概要
- AbilityMotionState.OnHit/OnMotionFinishedを購読し、対象キャラクターごとにDamagePopup_Viewを生成するMonoBehaviour。
- 表示位置は対象キャラクターのフィールド上のワールド座標([FieldCharacter_ParentView](FieldCharacter_ParentView.md).TryGetTransform)を、生成する瞬間に1回だけ[WorldToCanvasUtility](WorldToCanvasUtility.md)でCanvasのローカル座標に変換して決める。味方・敵いずれも同じ変換ロジックを使う(ステータスパネルの位置には依存しない)。
- ポップアップは`_displaySeconds`(既定1.2秒程度)で自壊する短命な表示のため、[EnemyStatus_ChildView](EnemyStatus_ChildView.md)のような`LateUpdate`での毎フレーム追従は行わない。生成時点の1回の変換で位置を固定し、その後キャラクターが動いてもポップアップは追従しない。
- 単発ヒット(`_hitDamagePopupPrefab`)と終了時の合計ダメージ(`_totalDamagePopupPrefab`)でプレハブ・頭上オフセットを分けて持つ。単発ヒット側は、連続ヒット時にポップアップの座標が完全に重なって読みにくくならないよう、`_hitPositionJitterRange`の範囲でX/Yにランダムなブレを加える。合計ダメージ側はブレを加えない。
- OnHitは1ヒットごとの対象別ダメージ内訳、OnMotionFinishedはそのモーション全体を通じた対象別合計ダメージを運ぶ。OnMotionFinished側はAttackCountが1(単発)の場合は表示しない仕様のため、直前のOnMotionRequestedで受け取ったヒット数を保持しておき判定に使う。
- 合計ダメージポップアップを生成するたびに[TotalDamagePopupState](TotalDamagePopupState.md).NotifySpawnedを呼び、そのポップアップが自壊する直前(DamagePopup_View.Setupの`onDisappeared`コールバック)にNotifyDisappearedが呼ばれるよう配線する。これにより、合計ダメージポップアップの表示中かどうかを[Turn_ParentView](Turn_ParentView.md)側で参照できる([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加。詳細は[ターン進行システム(CTBゲージ式)](../機能/ターン進行システム(CTBゲージ式).md)「終了時合計ダメージポップアップ待ち」節参照)。単発ヒット用のポップアップ(OnHit)にはこの通知は不要なため、onDisappearedはnullのまま渡す。
- シーケンス上は、[AbilityMotionState](AbilityMotionState.md)と[FieldCharacter_ParentView](FieldCharacter_ParentView.md)を仲介し、「ダメージが発生した」というModelの通知を実際の画面上の数値表示に変換する部分を担う。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド
```csharp
public class DamagePopup_ParentView : MonoBehaviour
{
    [SerializeField] RectTransform _canvasRectTransform; // ポップアップの生成先Canvas RootのRectTransform
    [SerializeField] Camera _worldCamera; // ワールド座標→スクリーン座標変換に使うカメラ

    [SerializeField] GameObject _hitDamagePopupPrefab; // 単発ヒットごとのダメージポップアップ(跳ねる演出あり)
    [SerializeField] Vector3 _hitHeadOffset; // 単発ダメージの頭上オフセット
    [SerializeField] float _hitPositionJitterRange = 0.3f; // 単発ダメージの生成位置のX/Yに加えるランダムなブレの範囲(連続ヒットで重ならないように)

    [SerializeField] GameObject _totalDamagePopupPrefab; // 終了時の合計ダメージポップアップ(跳ねる演出なし)
    [SerializeField] Vector3 _totalHeadOffset; // 合計ダメージの頭上オフセット

    FieldCharacter_ParentView _fieldCharacterParentView;
    TotalDamagePopupState _totalDamagePopupState; // 合計ダメージポップアップの生成/消滅をNotifySpawned/NotifyDisappearedで通知する先
    int _pendingHitCount; // 直近のRequestMotionのヒット数。2以上の場合のみ終了時合計を表示する判定に使う
}
```

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。FieldCharacter_ParentView・TotalDamagePopupStateをフィールドに保持し、abilityMotionStateのOnMotionRequested/OnHit/OnMotionFinishedをそれぞれ購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - abilityMotionState: [AbilityMotionState](AbilityMotionState.md)(OnMotionRequested/OnHit/OnMotionFinishedを持つ)がDIされる
  - fieldCharacterParentView: [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(対象キャラクターのフィールド上ワールドTransformをTryGetTransformで解決できる)がDIされる
  - totalDamagePopupState: [TotalDamagePopupState](TotalDamagePopupState.md)(合計ポップアップの表示中フラグ)がDIされる([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)

### OnHit
- private。対象別ダメージ内訳1件ごとに、`_hitHeadOffset`へX/Yのランダムなブレ(`_hitPositionJitterRange`の範囲)を加えた値をheadOffsetとしてSpawnPopupに渡す(プレハブは`_hitDamagePopupPrefab`、onDisappearedはnull)。
- Construct内で購読したabilityMotionState.OnHitが発火するたびに呼ばれる(AnimationEvent経由のNotifyHit呼び出し1回につき1回)。
- 引数
  - targetDamages: そのヒットで発生した対象ごとのダメージ一覧(AbilityHitTargetDamageのリスト)。単体対象なら1件、全体攻撃なら複数件

### OnMotionFinished
- private。直前のOnMotionRequestedで記録したヒット数が2未満(単発)なら何もせず終了。2以上なら、対象別合計ダメージ1件ごとに`_totalDamagePopupState.NotifySpawned()`を呼んだ上で、`_totalHeadOffset`(ブレなし)をheadOffsetとしてSpawnPopupに渡す(プレハブは`_totalDamagePopupPrefab`、onDisappearedは`_totalDamagePopupState.NotifyDisappeared`。[#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)。
- Construct内で購読したabilityMotionState.OnMotionFinishedが発火するたびに呼ばれる(AnimationEvent経由のNotifyMotionFinished呼び出し1回につき1回)。
- 引数
  - totalByTarget: そのモーション全体を通じて対象ごとに与えた合計ダメージ一覧(AbilityHitTargetDamageのリスト)

### SpawnPopup
- private。`_fieldCharacterParentView.TryGetTransform(target, out targetTransform)`で対象のワールドTransformを取得できなければエラーログを出し、`onDisappeared`が渡されていればここで呼んでから(NotifySpawnedと対にするため、[#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)打ち切る。解決できれば`WorldToCanvasUtility.Convert(targetTransform.position + headOffset, _worldCamera, _canvasRectTransform)`で`_canvasRectTransform`基準のローカル座標に変換する。渡されたprefabを`_canvasRectTransform`の子としてInstantiateしてanchoredPositionにlocalPointを設定し、DamagePopup_View.Setupにダメージ数値とonDisappearedを渡す。
- OnHit/OnMotionFinishedから、表示すべきダメージ1件ごとに呼ばれる。
- 引数
  - target: ダメージを受けたCharacterStatus(味方・敵いずれもありうる)
  - damage: そのキャラクターに表示すべきダメージ数値
  - prefab: Instantiateするプレハブ(`_hitDamagePopupPrefab`または`_totalDamagePopupPrefab`)
  - headOffset: 頭上オフセット(単発は`_hitHeadOffset`+ブレ、合計は`_totalHeadOffset`)
  - onDisappeared: DamagePopup_View.Setupへそのまま渡すコールバック(単発ヒットはnull、合計ダメージは`_totalDamagePopupState.NotifyDisappeared`)

`DamagePopup_ParentView.cs:26-74`

## 設計判断の経緯
- 合計ダメージポップアップの表示中フラグの管理は、既存の`BattleMenuManager.IsAbilityMenuHidden`/`TurnManager.IsTurnDisplayReady`と同型の「Viewが完了をNotifyし、別の消費者がそれを待つ」パターンを踏襲し、専用の小さなModel([TotalDamagePopupState](TotalDamagePopupState.md))として切り出した([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d))。DamagePopup_ParentView自身に状態を持たせる案もあったが、この状態を必要とするのは別機能側の[Turn_ParentView](Turn_ParentView.md)であり、View同士を直接参照させるより共有Modelを介した方が結合が弱くなるためこの形にした。
- 対象キャラクターのTransform解決ロジック(Team判定+PartyIndex範囲チェック)は当初SpawnPopup内に直接書いていたが、FieldCharacter_ParentView.OnMotionRequestedの同等ロジックと重複していたため、[FieldCharacter_ParentView.TryGetTransform](FieldCharacter_ParentView.md)に共通化した。
- 単発ヒットと合計ダメージのポップアップは、当初1つのプレハブ+Setupの引数(bool)で跳ねる演出の有無を切り替える設計だったが、見た目の作り込みをプレハブごとに独立させたい(将来色やレイアウトを個別調整したい)という要望を受け、プレハブ自体を分離した。

## 未実装として残っている部分
特になし。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
