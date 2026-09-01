---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/DamagePopup_ParentView.cs
---

# DamagePopup_ParentView

## 概要
- AbilityMotionState.OnHit/OnMotionFinishedを購読し、対象キャラクターごとにDamagePopup_Viewを生成するMonoBehaviour。
- 表示位置は対象キャラクターのフィールド上のワールド座標([FieldCharacter_ParentView](FieldCharacter_ParentView.md)が保持する`AllyTransforms`/`EnemyTransforms`)を、生成する瞬間に1回だけスクリーン座標経由でCanvasのローカル座標に変換して決める。味方・敵いずれも同じ変換ロジックを使う(ステータスパネルの位置には依存しない)。
- ポップアップは`_displaySeconds`(既定1.2秒程度)で自壊する短命な表示のため、[EnemyStatus_ChildView](EnemyStatus_ChildView.md)のような`LateUpdate`での毎フレーム追従は行わない。生成時点の1回の変換で位置を固定し、その後キャラクターが動いてもポップアップは追従しない。
- OnHitは1ヒットごとの対象別ダメージ内訳、OnMotionFinishedはそのモーション全体を通じた対象別合計ダメージを運ぶ。OnMotionFinished側はAttackCountが1(単発)の場合は表示しない仕様のため、直前のOnMotionRequestedで受け取ったヒット数を保持しておき判定に使う。
- シーケンス上は、[AbilityMotionState](AbilityMotionState.md)と[FieldCharacter_ParentView](FieldCharacter_ParentView.md)を仲介し、「ダメージが発生した」というModelの通知を実際の画面上の数値表示に変換する部分を担う。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド
```csharp
public class DamagePopup_ParentView : MonoBehaviour
{
    [SerializeField] RectTransform _canvasRectTransform; // ポップアップの生成先Canvas RootのRectTransform
    [SerializeField] Camera _worldCamera; // ワールド座標→スクリーン座標変換に使うカメラ
    [SerializeField] GameObject _damagePopupPrefab; // DamagePopup_Viewを持つプレハブ
    [SerializeField] Vector3 _headOffset; // 対象キャラクターの頭上に浮かせるワールド座標オフセット

    FieldCharacter_ParentView _fieldCharacterParentView;
    int _pendingHitCount; // 直近のRequestMotionのヒット数。2以上の場合のみ終了時合計を表示する判定に使う
}
```

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。FieldCharacter_ParentViewをフィールドに保持し、abilityMotionStateのOnMotionRequested/OnHit/OnMotionFinishedをそれぞれ購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - abilityMotionState: [AbilityMotionState](AbilityMotionState.md)(OnMotionRequested/OnHit/OnMotionFinishedを持つ)がDIされる
  - fieldCharacterParentView: [FieldCharacter_ParentView](FieldCharacter_ParentView.md)(対象キャラクターのフィールド上ワールドTransformをAllyTransforms/EnemyTransformsとして持つ)がDIされる

### OnHit
- private。渡された対象別ダメージ内訳を1件ずつSpawnPopupに渡す。
- Construct内で購読したabilityMotionState.OnHitが発火するたびに呼ばれる(AnimationEvent経由のNotifyHit呼び出し1回につき1回)。
- 引数
  - targetDamages: そのヒットで発生した対象ごとのダメージ一覧(AbilityHitTargetDamageのリスト)。単体対象なら1件、全体攻撃なら複数件

### OnMotionFinished
- private。直前のOnMotionRequestedで記録したヒット数が2未満(単発)なら何もせず終了。2以上なら、渡された対象別合計ダメージを1件ずつSpawnPopupに渡す。
- Construct内で購読したabilityMotionState.OnMotionFinishedが発火するたびに呼ばれる(AnimationEvent経由のNotifyMotionFinished呼び出し1回につき1回)。
- 引数
  - totalByTarget: そのモーション全体を通じて対象ごとに与えた合計ダメージ一覧(AbilityHitTargetDamageのリスト)

### SpawnPopup
- private。対象のTeamに応じて`_fieldCharacterParentView`のAllyTransforms/EnemyTransformsから対象のワールドTransformを取得し、`_worldCamera.WorldToScreenPoint(targetTransform.position + _headOffset)`でスクリーン座標に変換した上で、`RectTransformUtility.ScreenPointToLocalPointInRectangle(_canvasRectTransform, screenPoint, null, out localPoint)`で`_canvasRectTransform`基準のローカル座標に変換する。`_damagePopupPrefab`を`_canvasRectTransform`の子としてInstantiateしてanchoredPositionにlocalPointを設定し、DamagePopup_View.Setupにダメージ数値を渡す。
- OnHit/OnMotionFinishedから、表示すべきダメージ1件ごとに呼ばれる。
- 引数
  - target: ダメージを受けたCharacterStatus(味方・敵いずれもありうる)
  - damage: そのキャラクターに表示すべきダメージ数値

## 未実装として残っている部分
- 上記の設計は未実装。実装完了後、実際のコード(ファイル:行番号)に合わせて更新する。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
