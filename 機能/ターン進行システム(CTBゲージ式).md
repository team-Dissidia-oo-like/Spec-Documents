# ターン進行システム(CTBゲージ式)

## 概要
CTB(Conditional Turn-Based)ゲージ式のターン進行システム。各キャラクターがSpeedに応じてゲージを貯め、閾値(100)に到達した順に行動する。チケット[No.89](https://app.notion.com/p/3c05414bc8b781c190dff1af0d6e6f0a)で実装。行動順の計算そのものと「誰が今行動するか」の確定のみを担い、アビリティ選択・実行といった実際の行動処理は呼び出し元([BattleLoop](../クラス設計/BattleLoop.md))の責務として明確に分離されている。

```mermaid
sequenceDiagram
    participant BLoop as BattleLoop
    participant TM as TurnManager
    participant Calc as TurnOrderCalculator
    participant SEM as StatusEffectManager
    participant TVM as Turn_ViewModel
    participant TPV as Turn_ParentView

    BLoop->>TM: AdvanceTurn()
    TM->>Calc: Advance(characters)
    Note over Calc: ここからNo.106のスコープ
    Calc->>Calc: 戦闘不能(IsAlive=false)キャラを候補から除外
    Note over Calc: ここまでNo.106のスコープ
    Calc-->>TM: TurnNode(行動キャラ確定)
    TM-->>BLoop: 行動キャラ(CharacterStatus)
    BLoop->>BLoop: アビリティ選択/実行(プレイヤーorAI)
    BLoop->>TM: EndTurn(actor)
    TM->>SEM: TurnEnded イベント発火
    SEM->>SEM: 対象の持続ターン-1、期限切れならOnRemoved
    TM->>TM: RefreshUpcomingTurns() (Simulateで先読み更新)
    TM-->>TVM: UpcomingTurns 更新通知
    TVM-->>TPV: 表示更新
    TPV->>TM: NotifyTurnDisplayReady(false)
    TPV->>TPV: 消化/シフト演出(DOTween、直列化)
    TPV->>TM: NotifyTurnDisplayReady(true)
    BLoop->>TM: WaitForTurnDisplayReadyAsync()で待機してから次手番へ
```

## クラス図
```mermaid
classDiagram
    class TurnOrderCalculator {
        +Simulate(characters, turnCount) List~TurnNode~
        +Advance(characters) TurnNode
        +Delay(target, characters)
    }
    class TurnNode {
        +CharacterStatus Actor
        +int TurnOrder
    }
    class TurnManager {
        +ReadOnlyReactiveProperty~List~TurnNode~~ UpcomingTurns
        +event TurnEnded
        +bool IsTurnDisplayReady
        +AdvanceTurn() CharacterStatus
        +EndTurn(actor)
        +NotifyTurnDisplayReady(bool)
    }
    class CharacterStatus {
        +float NextTurnCount
        +float Speed
        +bool IsAlive
    }
    class BattleMemberManager
    class StatusEffectManager
    class Turn_ViewModel
    class Turn_ParentView {
        +OnActorDied(view)
    }
    class TurnNode_ChildView {
        +event ActorDied
    }
    class BattleLoop
    class BuffDispelAndDelayAbilityDataAsset
    class TotalDamagePopupState {
        +ReadOnlyReactiveProperty~bool~ IsVisible
    }

    TurnManager --> BattleMemberManager : キャラ一覧を取得
    TurnManager --> TurnOrderCalculator : 行動順計算を委譲
    TurnOrderCalculator --> CharacterStatus : ゲージ(NextTurnCount)を参照/更新、IsAliveで行動者候補を絞込
    TurnOrderCalculator --> TurnNode : 生成
    StatusEffectManager ..> TurnManager : TurnEndedを購読(一方向)
    Turn_ViewModel --> TurnManager : UpcomingTurnsを購読
    Turn_ParentView --> Turn_ViewModel : 表示更新
    Turn_ParentView --> TurnManager : IsTurnDisplayReadyを更新
    Turn_ParentView --> TurnNode_ChildView : ActorDied購読、OnActorDiedで即時退場
    Turn_ParentView --> TotalDamagePopupState : IsVisibleを購読し退場アニメーション開始を待つ
    TurnNode_ChildView ..> CharacterStatus : CurrentHp購読
    BattleLoop --> TurnManager : AdvanceTurn/EndTurnを直接呼び出す
    BuffDispelAndDelayAbilityDataAsset --> TurnOrderCalculator : Delay()を呼ぶ
```

## 主要クラス
- [`TurnOrderCalculator`](../クラス設計/TurnOrderCalculator.md)(`Assets/Project/Scripts/Battle/Models/System/Timeline/Turn/TurnOrderCalculator.cs`): 行動順計算のロジック本体。
- [`TurnNode`](../クラス設計/TurnNode.md): 1件分の行動順を表す値オブジェクト(`Actor`, `TurnOrder`)。
- [`TurnManager`](../クラス設計/TurnManager.md): [BattleMemberManager](../クラス設計/BattleMemberManager.md)と`TurnOrderCalculator`を束ね、先読みリスト`UpcomingTurns`を`ReadOnlyReactiveProperty`として公開。`TurnEnded`イベントで手番終了を他機能(バフ・デバフなど)に通知する。
- [`CharacterStatus`](../クラス設計/CharacterStatus.md): `NextTurnCount`(ゲージ値)、`Speed`、`Attack`、`Defense`等のステータスを保持。
- [`TotalDamagePopupState`](../クラス設計/TotalDamagePopupState.md): 終了時合計ダメージポップアップの表示中フラグを保持する([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)。[アビリティモーション再生とダメージ表示](アビリティモーション再生とダメージ表示.md)側の`DamagePopup_ParentView`が更新し、`Turn_ParentView`が退場アニメーション開始のゲートに使う。

## ゲージ計算のアルゴリズム (AdvanceToNextActor)
各キャラについて「閾値(100)に届くまでの残りtick数」 = `(100 - gauge) / speed` を計算し、最小tickのキャラが次の行動者となる。同tickなら速度が高い方を優先。行動者確定後、全キャラのゲージをそのtick数分進める。

戦闘不能(`CharacterStatus.IsAlive == false`)のキャラは行動者選出の候補から除外する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。`Simulate`/`Advance`はいずれもこの`AdvanceToNextActor`を経由するため、ターン順ストリップ(`UpcomingTurns`)のルックアヘッド表示・実際の行動順選出の両方から戦闘不能キャラが一律で外れる。ゲージ自体は生死に関わらず全キャラ分を進める(蘇生などで復帰した際に不自然な優劣が生じないようにするため)。呼び出し元([BattleLoop](../クラス設計/BattleLoop.md).`TryGetResult`)が両陣営とも全滅していないことをターン進行前に必ず確認しているため、`characters`の中に生存キャラが1体も存在しない状態でこのメソッドが呼ばれることは無い(呼び出し元が保証する前提条件)。

```c#
static int AdvanceToNextActor(IReadOnlyList<CharacterStatus> characters, float[] gauges)
{
    int actorIndex = -1;
    float minTicks = 0f;
    for (int i = 0; i < characters.Count; i++)
    {
        if (!characters[i].IsAlive) continue;

        float ticks = TicksToThreshold(characters[i].Speed, gauges[i]);
        bool isFirstCandidate = actorIndex < 0;
        bool isFaster = ticks < minTicks;
        bool isTieButHigherSpeed = ticks == minTicks && characters[i].Speed > characters[actorIndex].Speed;
        if (isFirstCandidate || isFaster || isTieButHigherSpeed)
        {
            minTicks = ticks;
            actorIndex = i;
        }
    }

    for (int i = 0; i < characters.Count; i++)
    {
        gauges[i] += characters[i].Speed * minTicks;
    }

    return actorIndex;
}
```
(`TurnOrderCalculator.cs:48-70`。[#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)でIsAliveによる除外を追加)

## SimulateとAdvanceの違い
- `Simulate`: 引数`characters`の`NextTurnCount`を書き換えず(`CaptureGauges`でコピーを取る)、`turnCount`分の未来を先読みして返す。UIのターン予告表示に使う。
- `Advance`: 実際に`characters[i].NextTurnCount`を書き換え、1手進める。行動者のゲージは閾値分を差し引いた余りを保持する(ため込みは消えない)。

```c#
public TurnNode Advance(IReadOnlyList<CharacterStatus> characters)
{
    var gauges = CaptureGauges(characters);
    int actorIndex = AdvanceToNextActor(characters, gauges);
    for (int i = 0; i < characters.Count; i++)
    {
        characters[i].NextTurnCount = gauges[i];
    }
    characters[actorIndex].NextTurnCount -= ActionThreshold;
    return new TurnNode(characters[actorIndex], 1);
}
```

## TurnManagerの役割
```c#
public CharacterStatus AdvanceTurn()
{
    var actedNode = _turnOrderCalculator.Advance(_characters);
    return actedNode.Actor;
}

public void EndTurn(CharacterStatus actor)
{
    TurnEnded?.Invoke(actor);
    RefreshUpcomingTurns();
}
```
(`TurnManager.cs:33-45`。2026-08-29のNo.100で`RefreshUpcomingTurns`の呼び出し位置が`AdvanceTurn`から`EndTurn`へ移動した)

`AdvanceTurn`は行動キャラを確定するだけで、アビリティ選択など実際の行動処理は呼び出し元([BattleLoop](../クラス設計/BattleLoop.md))の責務。`EndTurn`は行動キャラの手番終了時に呼ばれる想定で、[StatusEffectManager](../クラス設計/StatusEffectManager.md)がこのイベントを購読し持続ターン減算を行う([バフ・デバフ/特殊パラメータ基盤](バフ・デバフ／特殊パラメータ基盤.md)を参照)。TurnManager自身はStatusEffectManagerの存在を知らず、イベント経由の一方向依存になっている。

設計判断(2026-08-29、No.100): 当初`RefreshUpcomingTurns`は`AdvanceTurn`側で呼んでいたが、`UpcomingTurns`(Viewが購読するターン順ストリップ)の更新はターンノードの「消化演出」トリガーになるため、行動キャラが確定した瞬間ではなく、その行動(アビリティ実行など)が完全に終わったあとに発火させたいという要件で`EndTurn`へ移した。

## ターン表示の同期待ち (IsTurnDisplayReady) — 2026-08-29 No.100で追加
`TurnManager`は`_isTurnDisplayReady`(初期値true)を持ち、`NotifyTurnDisplayReady(bool)`でView側から更新される(`TurnManager.cs:22-26, 52-56`)。[Turn_ParentView](../クラス設計/Turn_ParentView.md)は`UpcomingTurns`更新の度に一旦falseへ倒し、消化/シフト演出(DOTweenのシーケンス、演出が連続する場合はQueueで直列化)が全て完了してから改めてtrueへ戻す(`Turn_ParentView.cs:49-73`)。[BattleLoop](../クラス設計/BattleLoop.md)は`WaitForTurnDisplayReadyAsync`でこれを待ってから次の手番処理へ進むため、View側の演出中に次のアビリティ選択UIなどが割り込むことはない(`BattleLoop.cs:59-60, 151-170`)。

## 行動順遅延 (Delay) — 2026-08-22 No.87で追加
`TurnOrderCalculator.Delay(target, characters)`は、targetの次回の行動予定を現在の行動順予測(Simulate)上で1つ後ろ(直後に控える別キャラの直後)にずらす(`TurnOrderCalculator.cs:39-74`)。内部では`characters.Count * 4 + 4`件先まで先読みしてtargetの次回とその直後の別キャラを探し、その直後キャラが閾値に届くよりわずかか(`DelayEpsilon = 0.001f`)にtarget.NextTurnCountを再設定する。バトルフロー側からは[`BuffDispelAndDelayAbilityDataAsset`](../クラス設計/BuffDispelAndDelayAbilityDataAsset.md).ApplyAdditionalEffectが呼ぶ(No.87で追加された、バフ解除+行動順遅延を同時に行うアビリティ)。後継キャラが見つからない(先読み範囲内にtargetの次回行動がない/他キャラがいない)場合は何もしない。

## テストで保証されている挙動 (TurnOrderCalculator_Test.cs)
- 高速なキャラが先に行動する(`Simulate_HigherSpeedActsFirst`)
- `Simulate`は元データのゲージを変更しない(`Simulate_DoesNotMutateSourceGauge`)
- 同tickは速度が高い方が優先(`Simulate_TieBreaksByHigherSpeed`)
- `Advance`は閾値消費後に余りを残さない(1体のみのケースでは必ず0になる仕様。`Advance_ConsumesThresholdAndLeavesNoRemainder`、以前は`...AndKeepsRemainder`という逆の期待値だったがNo.91で修正済み。下記参照)
- `Delay`は後継キャラの直後にターンをずらす(`Delay_SwapsTargetWithNextScheduledActor`)、後継がいなければ何もしない(`Delay_WithNoOtherCharacter_DoesNotChangeGauge`)
- `TurnOrder`は1から連番で振られる(`Simulate_ReturnsSequentialTurnOrderNumbers`)

## 戦闘不能キャラの即時退場(ターン順ストリップ) — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
上記のAdvanceToNextActorの除外により「戦闘不能キャラが実際に行動することはない」ことは保証されるが、ターン順ストリップ(`UpcomingTurns`)の表示自体は`EndTurn`時にしか再計算されないため、そのままでは戦闘不能になった瞬間から次の`EndTurn`までの間、死んだキャラのアイコンが表示され続けてしまう。これを避けるため、`UpcomingTurns`の再計算とは独立した経路で、見た目だけをその場で即座に更新する。

```mermaid
sequenceDiagram
    participant CS as CharacterStatus
    participant TNCV as TurnNode_ChildView
    participant TPV as Turn_ParentView

    Note over CS,TPV: ここからNo.106のスコープ
    CS->>CS: CurrentHpが0になる
    CS-->>TNCV: CurrentHp購読通知
    TNCV->>TNCV: ActorDied発火
    TPV->>TPV: OnActorDied(view)
    TPV->>TNCV: BuildExitSequenceで拡大+フェードアウト(ターン消化時と同じ演出)
    TPV->>TPV: 退場後、後続ノードを1枠ずつ左へ詰める(RemoveAndCloseGap)
    Note over CS,TPV: ここまでNo.106のスコープ
```

- [`TurnNode_ChildView`](../クラス設計/TurnNode_ChildView.md)が`Setup`のたびに担当キャラの`CurrentHp`を購読し直し、0になった瞬間に`ActorDied`イベントを発火する。
- [`Turn_ParentView`](../クラス設計/Turn_ParentView.md)は各ノード生成時(`CreateNode`)に一度だけ`ActorDied`を購読し、発火したら`ShiftNodes`(通常のターン消化)と同じ拡大+フェードアウトのアニメーション(`BuildExitSequence`として共通化)を再生したうえで、そのノードを`_instances`から取り除き後続を詰める(`RemoveAndCloseGap`)。
- **この詰め直しは近似値であることに注意**: `TurnOrderCalculator`のゲージ計算アルゴリズム上、ある候補が除外されると以降の当選タイミング(tick数)自体が変わりうるため、死亡ノードを取り除いて後続を単純に1つずつ詰めた結果は、次に`Simulate`を再計算した場合の「真の」並び順と厳密には一致しない場合がある。ただし実際に行動するキャラは`AdvanceToNextActor`側で保証済みであり、この差分は次の`EndTurn`での`RefreshUpcomingTurns`によって自然に補正されるため、View表示上の一時的な近似として許容している(2026-09-07、ユーザー承認済み)。
- `ShiftRemainingAndSpawnNewest`の末尾ノード生成は、通常の1件だけでなく`RemoveAndCloseGap`で事前に減った分もまとめて補充できるよう「不足数ぶんループ」する形に一般化されている(`Turn_ParentView.cs`)。

## 終了時合計ダメージポップアップ待ち(ターン順ストリップ) — [#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加
ターン消化時の退場アニメーション([`ShiftNodes`](../クラス設計/Turn_ParentView.md))は`UpcomingTurns`の更新(`EndTurn`)に連動して開始する。一方、[アビリティモーション再生とダメージ表示](アビリティモーション再生とダメージ表示.md)側の終了時合計ダメージポップアップ(「Total Damage」表示)も同じ`AbilityMotionState.OnMotionFinished`を起点に生成されるため、何も対策しなければポップアップの表示中にターンアイコンの退場が先に始まってしまう。これを避けるため、[`TotalDamagePopupState`](../クラス設計/TotalDamagePopupState.md)経由でポップアップの表示状態を共有し、消滅を待ってから退場アニメーションを開始する。既存の`IsTurnDisplayReady`/[`BattleMenuManager`](../クラス設計/BattleMenuManager.md).`IsAbilityMenuHidden`と同型の「Viewが完了をNotifyし、別の消費者が待つ」パターンを踏襲している。

```mermaid
sequenceDiagram
    participant AMS as AbilityMotionState
    participant Popup as DamagePopup_ParentView
    participant State as TotalDamagePopupState
    participant TPV as Turn_ParentView

    Note over AMS,TPV: ここからNo.165のスコープ
    AMS-->>Popup: OnMotionFinished(対象別合計ダメージ)
    Popup->>State: NotifySpawned() (対象ごとに合計ポップアップ生成のたび)
    AMS-->>TPV: (BattleLoop経由でEndTurn→UpcomingTurns更新)
    TPV->>TPV: ShiftNodes: IsVisible.CurrentValueがtrueの間は退場アニメーション開始を待つ
    Popup->>Popup: 表示秒数(既定2.2秒)経過後、DamagePopup_Viewが自壊
    Popup->>State: NotifyDisappeared() (自壊直前)
    State-->>TPV: IsVisibleがfalseに変化
    TPV->>TPV: さらに_totalDamagePopupExitDelay秒(既定1.5秒)待って退場アニメーション開始
    Note over AMS,TPV: ここまでNo.165のスコープ
```

- 合計ポップアップが表示されない(単発ヒットの)ターン消化では`IsVisible`が最初からfalseのため、待たずに即座に退場アニメーションを開始する(この機能追加前と挙動は変わらない)。
- 消滅した瞬間に退場アニメーションを始めると間が詰まって見えるため、`Turn_ParentView._totalDamagePopupExitDelay`(既定1.5秒)でさらに余白を空けている(検証時のフィードバックにより追加)。
- この待機は`ShiftNodes`(通常のターン消化)のみに適用され、戦闘不能による即時退場(`OnActorDied`、上記「戦闘不能キャラの即時退場」節参照)には適用しない。
- `IsVisible`の購読は`.AddTo(this)`で`Turn_ParentView`のライフタイムに紐付けている。これにより、演出待機中にシーン遷移等でこのGameObjectが破棄された場合でも、購読が残り続けて破棄済みのノードに対してコールバックが発火する事故を防いでいる(PRレビューで指摘され追加)。

## 未実装として残っている部分
特になし。過去に既知の課題としてあった`Advance`の残ターン計算の不一致は下記の通りNo.91で解決済み。

## 解決済みの既知の課題 (No.91) — 2026-08-31時点で更新
`TurnOrderCalculator.Advance`の残ターン計算がテストの期待値と不一致だった問題は[No.91](https://app.notion.com/p/3c05414bc8b78102bc42d2e6ab9a6acf)で調査され、実装(連続時間モデル、閾値ちょうどに到達させる設計)を正とし、テスト側の期待値(20→0)とテスト名を修正する形で解決済み([PR #133](https://github.com/OzuAkira/Dissidia-oo-like/pull/133))。つまり単一キャラのケースではSpeedの値に関わらず行動後の残ゲージは必ず0になる仕様が正として確定した。なお`AdvanceToNextActor`のアルゴリズム上、行動者は「閾値までのtick数が最小だったキャラ」であり、その最小tick数だけ全キャラのゲージを進めるため、行動者のゲージは代数的に常にちょうど100(閾値)に到達する。したがってこの「残り0」という性質はキャラクター数によらず一般に成り立つ([`TurnOrderCalculator`](../クラス設計/TurnOrderCalculator.md)参照)。
