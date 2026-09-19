# 敵ギミック(HPストッパー)

## 概要
敵のHPが指定した下限値まで減ったらそこで止まり、解除条件を満たすまでそれ以上減らなくなる(=倒せなくなる)ギミック。チケット[#175](https://app.notion.com/p/3dd5414bc8b781579518fb17ca5e502c)で実装され、ミッションギミック全般を扱う親チケット[#170](https://app.notion.com/p/3d65414bc8b7800b8108f413a61f5dfe)配下の最初の1つにあたる。

ストッパー本体(HP下限へのクランプ・発動/解除状態の保持・判定の駆動・発動/解除通知演出・HPバー上の区切り線表示)は共通クラスとして実装し、**敵ごとに変わるのは解除条件・段数・各段のメッセージだけ**になるよう切り出してある。解除条件は抽象ScriptableObject[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)を継承した派生クラスとして個別に記述し、アセットとして[EnemyDataAsset](../クラス設計/EnemyDataAsset.md)から参照する。この「抽象ScriptableObject + 派生クラスで個別ロジック」という構成は、[AbilityDataAsset](../クラス設計/AbilityDataAsset.md).`ApplyAdditionalEffect`や[StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md).`OnApplied`で既に使われているパターンを踏襲したもの。

解除条件が見るのは**受けた攻撃の属性**(`AttributeType`・`AttackType`)であり、バフ・デバフの付与状況ではない。判定パターンは一致(指定した属性・攻撃タイプに一致したら解除)と除外(指定した属性以外なら解除)の2種類を用意している。解除判定は「ストッパーが既に発動していて(HPが`StopHp`に達していて)、かつストッパーを持つ敵が攻撃対象に含まれたアビリティが実行されたとき」にだけ走る。

1体の敵は複数段のHPストッパーを持てる(段階式)。段は設定順に1つずつアクティブになり、ある段が解除されると次の段がアクティブになる。

```mermaid
sequenceDiagram
    participant BMM as BattleMemberManager
    participant Enemy as EnemyDataAsset
    participant CS as CharacterStatus
    participant BLoop as BattleLoop
    participant Exec as AbilityExecutor
    participant AMS as AbilityMotionState
    participant HSM as HpStopperManager
    participant Cond as HpStopperReleaseCondition
    participant Popup as TotalDamagePopupState
    participant Notice as HpStopperReleaseNoticeState
    participant Field as FieldCharacter_ParentView
    participant ESPV as EnemyStatus_ParentView
    participant ESCV as EnemyStatus_ChildView
    participant TM as TurnManager

    Note over BMM,TM: ここからNo.175のスコープ

    BMM->>Enemy: HpStoppers(リスト)設定を読む
    BMM->>CS: 有効な段をHpStopper(先頭)/HpStopperQueue(残り)へ振り分けて代入
    ESCV->>ESCV: Setup時、HpStopper+HpStopperQueueの全段ぶんStoperLineを生成

    BLoop->>Exec: Execute(ability, actor, ...)
    Exec->>AMS: RequestMotion(Attribute, AttackType, hits)
    AMS->>HSM: OnMotionRequested 通知
    activate HSM
    HSM->>CS: CurrentHpがStopHp以下か確認(まだなら評価自体をスキップ)
    HSM->>Cond: ShouldRelease(owner, attack)
    Cond-->>HSM: 属性が一致(または除外に含まれない)すれば true
    HSM->>CS: HpStopper へ解除予約を立てる(まだ解除しない)
    deactivate HSM

    AMS->>CS: ApplyDamage(damage)
    activate CS
    CS->>CS: 未解除ならStopHp、解除済みなら0を下限にクランプ
    CS->>CS: 反映後のHPがStopHp以下なら初回のみTryActivate(発動)
    deactivate CS

    AMS-->>BLoop: OnMotionFinished
    BLoop->>HSM: CollectActivationMessages() / CommitPendingReleases()
    activate HSM
    HSM->>CS: 発動通知を消費/予約済みの解除を確定(IsReleased = true、次の段があれば差し替え)
    HSM-->>BLoop: 発動・解除メッセージの一覧を連結して返す
    deactivate HSM
    BLoop->>Popup: IsVisibleがfalseになるのを待つ
    Popup-->>BLoop: 合計ダメージポップアップが消えた
    BLoop->>Notice: RequestNotice(message) (メッセージごとに)
    loop メッセージの件数ぶん、1件ずつ
        Notice->>Field: OnNoticeRequested 通知
        activate Field
        Field->>Field: 通知プレハブを生成し4.5秒表示して破棄、さらに1秒空ける
        Field->>Notice: NotifyNoticeFinished()
        deactivate Field
        Notice->>ESPV: OnNoticeRequested 通知
        ESPV->>ESCV: RefreshStopperLine() (解除確定済みの段の区切り線を破棄)
    end
    Notice-->>BLoop: IsPlaying が false になる
    BLoop->>TM: EndTurn(actor) でターンアイコンを左へシフト

    Note over BMM,TM: ここまでNo.175のスコープ
```

## クラス図
```mermaid
classDiagram
    class HpStopperReleaseCondition {
        <<abstract>>
        +ShouldRelease(owner, attack) bool
    }
    class AttackAttributeReleaseCondition {
        -bool _requireAttribute
        -AttributeType _attribute
        -bool _requireAttackType
        -AttackType _attackType
        +ShouldRelease(owner, attack) bool
    }
    class AttributeExclusionReleaseCondition {
        -List~AttributeType~ _excludedAttributes
        +ShouldRelease(owner, attack) bool
    }
    class HpStopperAttackInfo {
        +AttributeType Attribute
        +AttackType AttackType
    }
    class HpStopperSetting {
        +int StopHp
        +HpStopperReleaseCondition ReleaseCondition
        +string ActivationMessage
        +string ReleaseMessage
    }
    class EnemyDataAsset {
        +List~AbilityDataAsset~ Abilities
        +List~HpStopperSetting~ HpStoppers
    }
    class HpStopper {
        +int StopHp
        +string ActivationMessage
        +string ReleaseMessage
        +bool HasActivated
        +bool IsReleased
        +bool HasPendingRelease
        +TryActivate() bool
        +ConsumePendingActivationNotice() bool
        +MarkPendingReleaseIfSatisfied(owner, attack)
        +CommitPendingRelease() bool
        +GetHpFloor() int
    }
    class CharacterStatus {
        +int MaxHp
        +HpStopper HpStopper
        +Queue~HpStopper~ HpStopperQueue
        +ApplyDamage(amount)
    }
    class HpStopperManager {
        +CollectActivationMessages() IReadOnlyList~string~
        +CommitPendingReleases() IReadOnlyList~string~
    }
    class TotalDamagePopupState {
        +IsVisible: ReadOnlyReactiveProperty~bool~
    }
    class HpStopperReleaseNoticeState {
        +OnNoticeRequested: Observable~string~
        +IsPlaying: ReadOnlyReactiveProperty~bool~
        +RequestNotice(message)
        +NotifyNoticeFinished()
    }
    class FieldCharacter_ParentView {
        -GameObject _stopperReleaseNoticePrefab
        -float _stopperReleaseNoticeSeconds
        -float _stopperReleaseNoticeGapSeconds
    }
    class HpStopperReleaseNotice_View {
        +Setup(message)
    }
    class AbilityMotionState {
        +OnMotionRequested: Observable~AbilityMotionRequest~
        +OnMotionFinished: Observable~IReadOnlyList~
    }
    class BattleLoop {
        -RunAsync(cancellation)
    }
    class BattleMemberManager {
        +IReadOnlyList~CharacterStatus~ Characters
    }
    class TurnManager {
        +EndTurn(actor)
    }
    class EnemyStatus_ChildView {
        -GameObject _stopperLinePrefab
        -RectTransform _stopperLineParent
        +RefreshStopperLine()
    }
    class EnemyStatus_ParentView {
        -RefreshStopperLines()
    }

    HpStopperReleaseCondition <|-- AttackAttributeReleaseCondition
    HpStopperReleaseCondition <|-- AttributeExclusionReleaseCondition
    HpStopperReleaseCondition ..> HpStopperAttackInfo : 引数として受け取る
    HpStopperSetting --> HpStopperReleaseCondition : ReleaseCondition
    EnemyDataAsset *-- HpStopperSetting : HpStoppers(リスト)
    CharacterStatus o-- HpStopper : HpStopper / HpStopperQueue
    HpStopper --> HpStopperReleaseCondition : ShouldRelease()
    BattleMemberManager --> CharacterStatus : 段の先頭/残りをHpStopper/HpStopperQueueへ代入
    HpStopperManager --> BattleMemberManager : Characters
    HpStopperManager --> HpStopper : TryActivate関連 / MarkPendingReleaseIfSatisfied() / CommitPendingRelease()
    HpStopperManager ..> AbilityMotionState : OnMotionRequested購読
    BattleLoop --> HpStopperManager : CollectActivationMessages() / CommitPendingReleases()
    BattleLoop ..> TotalDamagePopupState : IsVisible購読
    BattleLoop --> HpStopperReleaseNoticeState : RequestNotice()
    BattleLoop ..> HpStopperReleaseNoticeState : IsPlaying購読
    BattleLoop --> TurnManager : EndTurn()
    FieldCharacter_ParentView ..> HpStopperReleaseNoticeState : OnNoticeRequested購読
    FieldCharacter_ParentView --> HpStopperReleaseNotice_View : Setup()
    EnemyStatus_ParentView ..> HpStopperReleaseNoticeState : OnNoticeRequested購読
    EnemyStatus_ParentView --> EnemyStatus_ChildView : RefreshStopperLine()
    EnemyStatus_ChildView --> CharacterStatus : HpStopper/HpStopperQueueを読んでStoperLineを生成・破棄
```

## データ定義層(MasterSO)
[HpStopperSetting](../クラス設計/HpStopperSetting.md)は、HPストッパー1段ぶんの設定(`StopHp`・`ReleaseCondition`・`ActivationMessage`・`ReleaseMessage`)をまとめた`[Serializable]`なプレーンクラスで、[EnemyDataAsset](../クラス設計/EnemyDataAsset.md).`HpStoppers`(リスト)の要素として並ぶ。**リストの並び順がそのまま段の発動順になる。**

**「その段は無し」の表現方法**には`ReleaseCondition == null`を使う。Unityは`[Serializable]`なクラス型フィールドをnullのまま保持しないため、`HpStopperSetting`そのもののnull判定では「未設定」を表現できない。一方で`ScriptableObject`参照である`ReleaseCondition`は未設定のままnullを取れるので、こちらを判定に使っている。

[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)は解除条件の抽象基底クラス。`[CreateAssetMenu]`は付けず、アセットとして作成されるのは派生クラス側のみ([StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md)と同じ方針)。公開するのは`ShouldRelease(owner, attack)`1つだけで、派生クラスはこれをオーバーライドして条件を書く。

```csharp
public abstract class HpStopperReleaseCondition : ScriptableObject
{
    // 受けた攻撃の情報を見て、解除条件を満たしていればtrueを返す。HpStopperが被弾のたびに呼ぶ
    public abstract bool ShouldRelease(CharacterStatus owner, HpStopperAttackInfo attack);
}
```

第2引数の[HpStopperAttackInfo](../クラス設計/HpStopperAttackInfo.md)は、受けた攻撃の`AttributeType`と`AttackType`だけを持つ小さな`readonly struct`。[AbilityDataAsset](../クラス設計/AbilityDataAsset.md)そのものを渡さないのは、解除条件が参照してよい情報を属性2つに絞り、アビリティの威力・対象種別といった無関係な情報へ手が届かないようにするため。

具象派生クラスは判定パターンごとに2種類用意している。

- [AttackAttributeReleaseCondition](../クラス設計/AttackAttributeReleaseCondition.md) — **一致判定。** 指定した属性・攻撃タイプの攻撃を受けたら解除する。`AttributeType`と`AttackType`はそれぞれ「判定に使うかどうか」のbool付きで持ち、片方だけの指定(例:「攻撃タイプは問わず火属性なら解除」)も、両方指定したAND判定もできる。`AttributeType`には`None`があるので「未指定」を`None`で表現することもできるが、`AttackType`側には該当する値が無い(`Melee`/`Ranged`/`Magic`の3値のみ)ため、どちらもboolフラグで表現方法を揃えている。
- [AttributeExclusionReleaseCondition](../クラス設計/AttributeExclusionReleaseCondition.md) — **除外判定。** 除外リスト(`_excludedAttributes`)に含まれない属性の攻撃を受けたら解除する。「水属性と無属性以外の攻撃で解除したい」といった、一致判定では表現しづらい条件のために検証時のフィードバックで追加された。除外リストが空(未設定)のまま解除してしまう事故を防ぐため、空リストの場合は常に`false`(解除しない)を返すガードを持つ(自動レビューの指摘で追加)。

両クラスとも「一致/除外の切り替えフラグを1クラスに持たせる」のではなく、責務を分けた別クラスとして実装している。

## ランタイム層(Model)
[HpStopper](../クラス設計/HpStopper.md)はストッパー1段ぶんのランタイム状態(`StopHp`・`ActivationMessage`・`ReleaseMessage`・`HasActivated`・`IsReleased`・`HasPendingRelease`など)を保持するプレーンC#クラス。[CharacterStatus](../クラス設計/CharacterStatus.md)は「現在アクティブな1段」を`HpStopper`プロパティとして、「まだアクティブになっていない残りの段」を`HpStopperQueue`(`Queue<HpStopper>`)として保持する。ストッパーを持たない味方・敵では`HpStopper`がnull、`HpStopperQueue`は空のままになる。

[CharacterStatus](../クラス設計/CharacterStatus.md).`ApplyDamage`は、従来の「0未満にならないようクランプ」を「HP下限値でクランプ」に一般化したうえで、ダメージ反映後のHPが初めて`StopHp`に達した(=発動した)場合に[HpStopper](../クラス設計/HpStopper.md).`TryActivate()`を呼ぶ。

```csharp
// ダメージ量(正の値)を受け取り、HP下限値を下回らないようクランプしてHPへ反映する。
// 下限値はHPストッパー未設定・解除済みなら0、発動中ならStopHp。
public void ApplyDamage(int amount)
{
    // 既にHPが下限値より低い場合にダメージで回復してしまわないよう、現在HPも下限の候補に含める
    var lowerBound = Math.Min(HpStopper?.GetHpFloor() ?? 0, _currentHp.CurrentValue);
    _currentHp.Value = Math.Max(lowerBound, _currentHp.CurrentValue - amount);

    // 反映後のHPが初めてStopHpに達した(=ストッパーが発動した)場合はHpStopper側へ通知する。
    // HpStopperManagerがターン終了時にこれを拾い、解除メッセージと同じ仕組みで発動メッセージを表示する
    if (HpStopper != null && _currentHp.CurrentValue <= HpStopper.StopHp)
    {
        HpStopper.TryActivate();
    }
}
```

`Math.Min`で現在HPを下限の候補に含めているのは、`StopHp`より低いHPの状態でストッパーが有効になっている場合(テストで`SetCurrentHp`を使って組んだ状態など)に、ダメージを与えたはずがHPが`StopHp`まで**増える**という逆転が起きるのを防ぐため。`SetCurrentHp`はテスト用のセットアップ経路なのでストッパーの影響を受けず、従来通り0〜`MaxHp`のクランプのみを行う。

[BattleMemberManager](../クラス設計/BattleMemberManager.md).`BuildCharacters`は、敵の[CharacterStatus](../クラス設計/CharacterStatus.md)を組み立てる際に[EnemyDataAsset](../クラス設計/EnemyDataAsset.md).`HpStoppers`から`CreateHpStopperStages`で有効な段(`ReleaseCondition`が設定済みの要素)だけを取り出し、設定順のまま`Queue<HpStopper>`へ積む。先頭を`HpStopper`、残りを`HpStopperQueue`へ代入する。1件も無ければ`HpStopper`はnull、`HpStopperQueue`は空のままになる。プレイヤー側は生成しない(今回は敵専用のギミックのため)。

## 発動・解除判定の流れ
解除は「予約」と「確定」の2段階に分かれている。**解除の契機になった攻撃のダメージ自体はストッパーに止められ、通るのは次の攻撃から**という仕様を満たすためで、条件を満たした瞬間に`IsReleased`を立ててしまうと、同じアビリティのダメージが下限を割り込んでしまう。

1. **発動判定(評価の前提条件)** — [HpStopperManager](../クラス設計/HpStopperManager.md).`OnMotionRequested`は、対象の`CurrentHp`がまだ段の`StopHp`を上回っている間は解除条件の評価自体をスキップする。これが無いと、大ダメージの一撃でHPが`StopHp`を飛び越えて減る(この一撃自体は[CharacterStatus](../クラス設計/CharacterStatus.md).`ApplyDamage`側で`StopHp`にクランプされる)ケースで、まだ一度もHPが`StopHp`に達していないのに同じ一撃で解除条件まで満たしてしまい、プレイヤーが「止まった」ことを一度も見ないまま解除される、という見え方になってしまう(検証時の指摘で追加)。
2. **予約** — 上記のガードを通過した対象について、[HpStopperManager](../クラス設計/HpStopperManager.md)が`ShouldRelease`を評価する。満たしていれば`HasPendingRelease`を立てるだけで、`IsReleased`はまだ`false`のまま。`OnMotionRequested`はダメージがHPへ反映される前に発火するため、この時点ではまだ下限値は`StopHp`のままになる。
3. **確定** — [BattleLoop](../クラス設計/BattleLoop.md)がモーション完了(`OnMotionFinished`)を待った後、[HpStopperManager](../クラス設計/HpStopperManager.md).`CommitPendingReleases()`を明示的に呼ぶ。ここで初めて`IsReleased`が`true`になり、以降のダメージは下限0でクランプされる。**段階式の場合、この確定と同時に`HpStopperQueue`から次の段を取り出し、`HpStopper`へ差し替える。**

確定を[BattleLoop](../クラス設計/BattleLoop.md)からの明示的な呼び出しにしているのは、`OnMotionFinished`を[BattleLoop](../クラス設計/BattleLoop.md)自身も購読しており、両者が同じイベントを購読すると購読順に依存して「確定が先か、ターン進行が先か」が変わってしまうため。呼び出し順をコード上で読み取れる形にしてある。

解除判定に必要な`AttributeType`・`AttackType`は`AbilityMotionRequest`が運ぶ。従来この構造体は`ActorId`/`AbilityName`/`MotionStateName`/`Hits`しか持っていなかったため、この2つを追加する([AbilityMotionState](../クラス設計/AbilityMotionState.md)参照)。攻撃対象の一覧は`Hits`の`TargetDamages`から取れるので、対象の受け渡しのために別のフィールドは足していない。

発動と解除は同じ段について同一ターン中に両方起きることは無い(発動していない段の解除条件はそもそも評価されない)ため、[BattleLoop](../クラス設計/BattleLoop.md)は`CollectActivationMessages()`と`CommitPendingReleases()`の戻り値を単純に連結してよい。

## 発動・解除通知演出
**発動**(HPが初めて`StopHp`に達した瞬間)と**解除**(条件を満たした瞬間)のどちらも、プレイヤーにそれを伝えるメッセージを4.5秒間表示し、その間ターン進行を止める。ターンアイコンの左シフトはこの演出が終わってから始まる。

発動通知は検証時のフィードバックで追加された。発動していないうちは解除条件の評価自体が始まらないため、発動通知が無いと「突然ダメージが反映されなくなった」ようにしか見えない、という指摘を受けたもの。**解除メッセージと全く同じ通知の仕組み**を使うことで、新たな演出・Viewを増やさずに実現している。

[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)がModel側の窓口で、[TotalDamagePopupState](../クラス設計/TotalDamagePopupState.md)や`BattleIntroState`と同じ「Modelが要求を出し、Viewが演出して完了を通知し返す」形を踏襲している。表示すべきメッセージはキューで持ち、同じターンに複数件(発動・解除が同時に複数体で起きた場合)あれば1件ずつ順番に表示する。全件の表示が終わるまで`IsPlaying`が`true`であり続ける。

**同時に複数件あっても、メッセージ同士が重なって表示されることはない。** キューは「Viewが表示完了(`NotifyNoticeFinished`)を返すまで次のメッセージを発火しない」という形で排他制御されているため、表示自体は必ず1件ずつ・順番になる(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで確認)。そのうえで、1件目が消えてから2件目が表示され始めるまでに1秒の間隔(`_stopperReleaseNoticeGapSeconds`)を設け、A→B→Cが間髪入れずに切り替わって見づらくなることを避けている。この間隔は[FieldCharacter_ParentView](../クラス設計/FieldCharacter_ParentView.md)側が`NotifyNoticeFinished`を呼ぶタイミングを遅らせることで実現しており、[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)自体はこの間隔の存在を知らない。

**通知は終了時合計ダメージポップアップが画面から消えてから表示する。** 合計ダメージポップアップ([DamagePopup_ParentView](../クラス設計/DamagePopup_ParentView.md))も発動・解除通知も同じ`AbilityMotionState.OnMotionFinished`を起点に表示され始めるため、待たずに表示すると両者が同時に重なって見える(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで指摘)。[Turn_ParentView](../クラス設計/Turn_ParentView.md)がターンアイコンの退場演出開始を合計ダメージポップアップの消滅まで待っているのと同じ理由・同じ考え方。

[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)自体は[TotalDamagePopupState](../クラス設計/TotalDamagePopupState.md)を知らない。待ち合わせの責務は[BattleLoop](../クラス設計/BattleLoop.md)に置いた。[BattleLoop](../クラス設計/BattleLoop.md)は元々複数の演出完了通知をUniTaskでラップして直列に待つ役割を持っており(`WaitForMotionFinishedAsync`などと同じ形)、そこに1つ待機ステップを足すだけで済む。[HpStopperManager](../クラス設計/HpStopperManager.md)の`CollectActivationMessages()`/`CommitPendingReleases()`は発動・解除の確定だけを行い、メッセージ一覧を返すところまでに責務をとどめ、実際に`RequestNotice`を呼んで表示を開始するタイミングの制御は[BattleLoop](../クラス設計/BattleLoop.md)に委ねている。

```csharp
if (actor.Team == CharacterTeam.Player)
{
    await ExecutePlayerTurnAsync(actor, cancellation);
}
else
{
    await ExecuteEnemyTurnAsync(actor, cancellation);
}

// HPストッパーの発動(HPが初めてStopHpに達した)・解除をここで確定させる。いずれかが発生した
// 場合は、終了時合計ダメージポップアップが消えるのを待ってから通知メッセージを表示し、
// 表示が終わるまでターン進行を止める(EndTurnより前で止めることで、ターンアイコンの
// 左シフトが演出の後になる)。発動と解除は同じ段について同一ターン中に両方起きることは無いため
// (発動していない段の解除条件はそもそも評価されない)、単純に連結してよい
var activationMessages = _hpStopperManager.CollectActivationMessages();
var releaseMessages = _hpStopperManager.CommitPendingReleases();
var stopperMessages = activationMessages.Concat(releaseMessages).ToList();
if (stopperMessages.Count > 0)
{
    await WaitForTotalDamagePopupGoneAsync(cancellation);

    foreach (var message in stopperMessages)
    {
        _hpStopperReleaseNoticeState.RequestNotice(message);
    }

    await WaitForStopperReleaseNoticeAsync(cancellation);
}

_turnManager.EndTurn(actor);
```

View側は[FieldCharacter_ParentView](../クラス設計/FieldCharacter_ParentView.md)が担当する。アビリティ名ポップアップの表示先(`_abilityNameUiRoot`)と表示位置(`_abilityNameAnchoredPosition`)を既に持っており、通知メッセージも同じ位置に出すため、別Viewを新設せずここに同居させる。生成するプレハブはアビリティ名ポップアップ(`AbilityNameObject`)と同じ構成で、貼り付けるスクリプトだけ[HpStopperReleaseNotice_View](../クラス設計/HpStopperReleaseNotice_View.md)に差し替えたものを新規に用意する。発動・解除どちらのメッセージも同じプレハブ・同じ表示ロジックで表示され、内容(発動メッセージか解除メッセージか)の違いはメッセージ文字列だけで表現する。

表示秒数は`_stopperReleaseNoticeSeconds`(既定値4.5)としてInspectorから調整できるようにし、アビリティ名ポップアップの`_abilityNameDisplaySeconds`とは別フィールドにする。メッセージ間の間隔`_stopperReleaseNoticeGapSeconds`(既定値1)も同様にInspectorで調整できる独立したフィールドにする。

## HPバー上の区切り線表示(StoperLine)
敵のHPバー上に、各段の`StopHp`の位置を示す区切り線(`StoperLine`)を表示する。「HP下限の位置を手作業でピクセル調整せず、`Slider`のアンカー機構を使って自動配置できないか」という検証時の相談を受けて追加された。

[EnemyStatus_ChildView](../クラス設計/EnemyStatus_ChildView.md)が、Setup時に設定されている全段(`HpStopper` + `HpStopperQueue`の残り)ぶん、`StopHp / MaxHp`の割合の位置へ`_stopperLinePrefab`をInstantiateする。生成先は`_stopperLineParent`(`_hpSlider`のBackground、Fillと同じ階層)。位置決めは`RectTransform`の`anchorMin.x`/`anchorMax.x`を`StopHp / MaxHp`の正規化値に設定するだけで、`Slider`コンポーネント自体の機能(`fillRect`や`value`)は使わない。Background自体がSliderの全幅(x: 0〜1)にストレッチされているため、この計算だけで解像度・レイアウトに依存せず正しい位置に配置できる。

各区切り線は固有の`StopHp`値の位置に生成後は固定表示され、値に応じて動かすことはない(段階式でも、次の段が控えているだけで既存の区切り線の位置自体は変わらない)。対応する段が解除確定すると、その区切り線だけを破棄する。

[EnemyStatus_ParentView](../クラス設計/EnemyStatus_ParentView.md)が[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md).`OnNoticeRequested`(=いずれかの敵の発動・解除が確定したタイミング)を購読し、全[EnemyStatus_ChildView](../クラス設計/EnemyStatus_ChildView.md)の`RefreshStopperLine()`を呼び直す。`CurrentHp`の変動購読だけでは検知できない(HPが変化しないまま解除が確定することがあるため)ため、この通知イベントを流用している。

## スコープ外
- **ダメージ表示への反映。** [AbilityMotionState](../クラス設計/AbilityMotionState.md)の`OnHit`/`OnMotionFinished`が通知するダメージ量は計算上の値のままとし、クランプは[CharacterStatus](../クラス設計/CharacterStatus.md)のHP反映だけに閉じる。結果として、ストッパー発動中はダメージポップアップの数値とHPバーの減少量が一致しない状態になるが、これは意図した仕様。
- **被弾回数・累計ダメージによる解除。** [AttackAttributeReleaseCondition](../クラス設計/AttackAttributeReleaseCondition.md)/[AttributeExclusionReleaseCondition](../クラス設計/AttributeExclusionReleaseCondition.md)はどちらも「条件に合う攻撃を1回受けたら解除」のみ。回数や累計量を条件にする場合は[HpStopper](../クラス設計/HpStopper.md)側にカウンタが必要になる。
- **バフ・デバフによる解除。** 解除条件が見るのは受けた攻撃の属性のみで、[StatusEffectManager](../クラス設計/StatusEffectManager.md)は参照しない。
- **ターン経過による解除。** [TurnManager](../クラス設計/TurnManager.md).`TurnEnded`は購読しない。被弾を伴わない解除条件は扱えない。
- **1体に複数の解除条件を持たせること(単一段の中でのAND/OR)。** 1つの段の`ReleaseCondition`は1アセットのみ。複数条件の組み合わせが必要な場合は、[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)の派生クラス内でその論理ごと記述する(段を複数用意する「段階式」とは別の話)。
- **解除されたストッパーの再発動。** `IsReleased`は一度trueになったら戻らない。
- **味方へのHPストッパー付与。** [BattleMemberManager](../クラス設計/BattleMemberManager.md)は敵側にのみ[HpStopper](../クラス設計/HpStopper.md)を生成する。[CharacterStatus](../クラス設計/CharacterStatus.md)側の仕組み自体は陣営を問わないため、必要になれば`PlayerDataAsset`側に同じ設定を足すだけで済む。
