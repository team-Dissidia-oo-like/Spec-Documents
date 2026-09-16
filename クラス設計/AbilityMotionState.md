---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Ability/AbilityMotionState.cs
---

# AbilityMotionState

## 概要
- アビリティ実行(ダメージ確定などの効果処理)とモーション再生(View側)の間を仲介するRxベースの橋渡し役。AbilityExecutorがモーション再生を要求する入口(RequestMotion)と、モーション再生View側がヒット・再生終了を通知する入口(NotifyHit/NotifyMotionFinished)、それぞれに対応する購読用Observable(OnMotionRequested/OnHit/OnMotionFinished)を提供する。
- シーケンス的には、AbilityExecutorがダメージ計算・HP反映を確定させた直後にRequestMotionを呼び、モーション再生View側がOnMotionRequestedを購読して再生を開始、各ヒット・再生終了のAnimationEventからNotifyHit/NotifyMotionFinishedを呼ぶことでOnHit/OnMotionFinishedが発火する。BattleLoopはOnMotionFinishedを購読して次ターンへの進行を待機しており、「効果確定」と「見た目の再生」を切り離しつつ両者のタイミングを同期させる役割を持つ。
- OnHitは1ヒットぶんの対象別ダメージ内訳(`IReadOnlyList<AbilityHitTargetDamage>`)を、OnMotionFinishedはモーション全体(全ヒット)を通じて対象ごとに与えた合計ダメージ(同じく`IReadOnlyList<AbilityHitTargetDamage>`)を通知する。対象ごとの累積は内部のDictionary\<CharacterStatus, int\>(`_totalDamageByTarget`)で保持し、RequestMotionのたびにクリアする。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド・イベント
```csharp
public class AbilityMotionState
{
    readonly Subject<AbilityMotionRequest> _onMotionRequested = new();
    public Observable<AbilityMotionRequest> OnMotionRequested => _onMotionRequested;

    // 1ヒットぶんの、ターゲットごとのダメージ内訳を通知する
    readonly Subject<IReadOnlyList<AbilityHitTargetDamage>> _onHit = new();
    public Observable<IReadOnlyList<AbilityHitTargetDamage>> OnHit => _onHit;

    // モーション全体(全ヒット)を通じて対象ごとに与えた合計ダメージを通知する
    readonly Subject<IReadOnlyList<AbilityHitTargetDamage>> _onMotionFinished = new();
    public Observable<IReadOnlyList<AbilityHitTargetDamage>> OnMotionFinished => _onMotionFinished;

    readonly Queue<AbilityHit> _pendingHits = new();
    readonly Dictionary<CharacterStatus, int> _totalDamageByTarget = new(); // 対象ごとの累積ダメージ(RequestMotion時にクリア)
}
```

`AbilityHit`は集約値のみを保持する`DisplayDamage`フィールドを持たず、`TargetDamages`(対象ごとのダメージ内訳)のみを持つ。

`AbilityMotionRequest`は`ActorId`/`AbilityName`/`MotionStateName`/`Hits`に加えて、そのアビリティの`Attribute : AttributeType`と`AttackType : AttackType`を持つ。これは[HpStopperManager](HpStopperManager.md)がHPストッパーの解除条件(受けた攻撃の属性で判定する)を評価するために必要な情報で、[AbilityExecutor](AbilityExecutor.md)が[AbilityDataAsset](AbilityDataAsset.md)からそのまま写して渡す(詳細は[敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。攻撃対象の一覧は`Hits`の`TargetDamages`から取れるため、対象を運ぶための専用フィールドは追加していない。

## 各メソッドの解説

### RequestMotion
- モーション再生要求(AbilityMotionRequest)を受け取り、OnMotionRequestedへ流すpublicメソッド。あわせて`_totalDamageByTarget`をクリアする。
- AbilityExecutor.Executeの末尾、対象ごとのダメージ計算・HP反映・デバフ付与・追加効果の適用が全て終わった直後に1回呼ばれる。
- 引数
  - request: そのアビリティのMotionStateName(再生するモーションステート名)と、ヒットごとの対象別ダメージ一覧をまとめたAbilityMotionRequest

### NotifyHit
- モーション再生側が1ヒット分の演出タイミングで呼ぶ。対象ごとにApplyDamageでHPへ反映しつつ`_totalDamageByTarget`へ加算し、そのヒットのTargetDamagesをOnHitへ流す。
- モーション再生を担当するView側が、再生中の各ヒットに対応するAnimationEventから呼ぶ。
- 引数(なし。内部で保持しているpendingHitsの先頭を1件消費する)

### NotifyMotionFinished
- モーション再生が完全に終了したタイミングで呼ぶ。`_totalDamageByTarget`の内容をAbilityHitTargetDamageのリストに変換してOnMotionFinishedへ流す。
- モーション再生View側が再生終了のAnimationEventから呼ぶ。BattleLoopはOnMotionFinishedの発火を1回待ってから次のターンへ進む。
- 引数(なし)

`AbilityMotionState.cs:31-76`

## 未実装として残っている部分
特になし。

## テストで保証されている挙動
- RequestMotion→NotifyHit→NotifyMotionFinishedの一連の流れ、HP反映タイミングは`BattleLoop_Test`で保証済み。
- 対象別内訳の通知(OnHit/OnMotionFinishedのペイロード)に対するテストは未実装。
