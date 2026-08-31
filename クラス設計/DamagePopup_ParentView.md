---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/DamagePopup_ParentView.cs
---

# DamagePopup_ParentView

## 概要
- AbilityMotionState.OnHit/OnMotionFinishedを購読し、対象キャラクターごとにDamagePopup_Viewを生成するMonoBehaviour。位置決めは自前で行わず、対象のAllyStatus_ChildView/EnemyStatus_ChildViewのRectTransformの子としてInstantiateすることで、既存のステータスパネル追従ロジック(敵は頭上ワールド座標トラッキング、味方は固定スロット)にそのまま乗せる。
- OnHitは1ヒットごとの対象別ダメージ内訳、OnMotionFinishedはそのモーション全体を通じた対象別合計ダメージを運ぶ。OnMotionFinished側はAttackCountが1(単発)の場合は表示しない仕様のため、直前のOnMotionRequestedで受け取ったヒット数を保持しておき判定に使う。
- シーケンス上は、AbilityMotionStateとステータスパネルView(AllyStatus_ParentView/EnemyStatus_ParentView)を仲介し、「ダメージが発生した」というModelの通知を実際の画面上の数値表示に変換する部分を担う。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド
```csharp
public class DamagePopup_ParentView : MonoBehaviour
{
    [SerializeField] GameObject _damagePopupPrefab; // DamagePopup_Viewを持つプレハブ
    [SerializeField] Vector2 _popupAnchoredOffset; // ステータスパネル基準の表示オフセット

    AllyStatus_ParentView _allyStatusParentView;
    EnemyStatus_ParentView _enemyStatusParentView;
    int _pendingHitCount; // 直近のRequestMotionのヒット数。2以上の場合のみ終了時合計を表示する判定に使う
}
```

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。AllyStatus_ParentView/EnemyStatus_ParentViewをフィールドに保持し、abilityMotionStateのOnMotionRequested/OnHit/OnMotionFinishedをそれぞれ購読する。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - abilityMotionState: AbilityMotionState(OnMotionRequested/OnHit/OnMotionFinishedを持つ)がDIされる
  - allyStatusParentView/enemyStatusParentView: 対象キャラクターに対応するステータスパネルのRectTransformを引くために使う、DIされた既存View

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
- private。対象のTeamに応じてAllyStatus_ParentView/EnemyStatus_ParentViewのGetChildViewTransformでアンカーとなるRectTransformを取得し、`_damagePopupPrefab`をその子としてInstantiate、DamagePopup_View.Setupにダメージ数値を渡す。
- OnHit/OnMotionFinishedから、表示すべきダメージ1件ごとに呼ばれる。
- 引数
  - target: ダメージを受けたCharacterStatus(味方・敵いずれもありうる)
  - damage: そのキャラクターに表示すべきダメージ数値

## 未実装として残っている部分
- 設計段階(設計チケット)のため未実装。実装チケット完了後、実際のコード(ファイル:行番号)に合わせて更新する。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
