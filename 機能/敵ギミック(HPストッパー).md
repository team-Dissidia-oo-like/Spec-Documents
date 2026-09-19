# 敵ギミック(HPストッパー)

## 概要
敵のHPが指定した下限値まで減ったらそこで止まり、解除条件を満たすまでそれ以上減らなくなる(=倒せなくなる)ギミック。チケット[#175](https://app.notion.com/p/3dd5414bc8b781579518fb17ca5e502c)で実装され、ミッションギミック全般を扱う親チケット[#170](https://app.notion.com/p/3d65414bc8b7800b8108f413a61f5dfe)配下の最初の1つにあたる。

ストッパー本体(HP下限へのクランプ・解除状態の保持・解除判定の駆動・解除通知演出)は共通クラスとして実装し、**敵ごとに変わるのは解除条件と通知メッセージだけ**になるよう切り出してある。解除条件は抽象ScriptableObject[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)を継承した派生クラスとして個別に記述し、アセットとして[EnemyDataAsset](../クラス設計/EnemyDataAsset.md)から参照する。この「抽象ScriptableObject + 派生クラスで個別ロジック」という構成は、[AbilityDataAsset](../クラス設計/AbilityDataAsset.md).`ApplyAdditionalEffect`や[StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md).`OnApplied`で既に使われているパターンを踏襲したもの。

解除条件が見るのは**受けた攻撃の属性**(`AttributeType`・`AttackType`)であり、バフ・デバフの付与状況ではない。そのため解除判定は「ストッパーを持つ敵が攻撃対象に含まれたアビリティが実行されたとき」にだけ走る。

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
    participant TM as TurnManager

    Note over BMM,TM: ここからNo.175のスコープ

    BMM->>Enemy: HpStopper設定を読む
    BMM->>CS: ReleaseConditionが設定済みならHpStopperを生成して代入

    BLoop->>Exec: Execute(ability, actor, ...)
    Exec->>AMS: RequestMotion(Attribute, AttackType, hits)
    AMS->>HSM: OnMotionRequested 通知
    activate HSM
    HSM->>Cond: ShouldRelease(owner, attack)
    Cond-->>HSM: 属性が一致すれば true
    HSM->>CS: HpStopper へ解除予約を立てる(まだ解除しない)
    deactivate HSM

    AMS->>CS: ApplyDamage(damage)
    activate CS
    CS->>CS: 未解除ならStopHp、解除済みなら0を下限にクランプ
    deactivate CS

    AMS-->>BLoop: OnMotionFinished
    BLoop->>HSM: CommitPendingReleases()
    activate HSM
    HSM->>CS: 予約済みの解除を確定(IsReleased = true)
    HSM-->>BLoop: 解除メッセージの一覧を返す
    deactivate HSM
    BLoop->>Popup: IsVisibleがfalseになるのを待つ
    Popup-->>BLoop: 合計ダメージポップアップが消えた
    BLoop->>Notice: RequestNotice(message) (メッセージごとに)
    loop 解除メッセージの件数ぶん、1件ずつ
        Notice->>Field: OnNoticeRequested 通知
        activate Field
        Field->>Field: 通知プレハブを生成し4.5秒表示して破棄、さらに1秒空ける
        Field->>Notice: NotifyNoticeFinished()
        deactivate Field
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
    class HpStopperAttackInfo {
        +AttributeType Attribute
        +AttackType AttackType
    }
    class HpStopperSetting {
        +int StopHp
        +HpStopperReleaseCondition ReleaseCondition
        +string ReleaseMessage
    }
    class EnemyDataAsset {
        +List~AbilityDataAsset~ Abilities
        +HpStopperSetting HpStopper
    }
    class HpStopper {
        +int StopHp
        +string ReleaseMessage
        +bool IsReleased
        +bool HasPendingRelease
        +MarkPendingReleaseIfSatisfied(owner, attack)
        +CommitPendingRelease() bool
        +GetHpFloor() int
    }
    class CharacterStatus {
        +int MaxHp
        +HpStopper HpStopper
        +ApplyDamage(amount)
    }
    class HpStopperManager {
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

    HpStopperReleaseCondition <|-- AttackAttributeReleaseCondition
    HpStopperReleaseCondition ..> HpStopperAttackInfo : 引数として受け取る
    HpStopperSetting --> HpStopperReleaseCondition : ReleaseCondition
    EnemyDataAsset *-- HpStopperSetting : HpStopper
    CharacterStatus o-- HpStopper : HpStopper
    HpStopper --> HpStopperReleaseCondition : ShouldRelease()
    BattleMemberManager --> CharacterStatus : HpStopperを生成して代入
    HpStopperManager --> BattleMemberManager : Characters
    HpStopperManager --> HpStopper : MarkPendingReleaseIfSatisfied() / CommitPendingRelease()
    HpStopperManager ..> AbilityMotionState : OnMotionRequested購読
    BattleLoop --> HpStopperManager : CommitPendingReleases()
    BattleLoop ..> TotalDamagePopupState : IsVisible購読
    BattleLoop --> HpStopperReleaseNoticeState : RequestNotice()
    BattleLoop ..> HpStopperReleaseNoticeState : IsPlaying購読
    BattleLoop --> TurnManager : EndTurn()
    FieldCharacter_ParentView ..> HpStopperReleaseNoticeState : OnNoticeRequested購読
    FieldCharacter_ParentView --> HpStopperReleaseNotice_View : Setup()
```

## データ定義層(MasterSO)
[HpStopperSetting](../クラス設計/HpStopperSetting.md)は、1体の敵のHPストッパー設定(`StopHp`・`ReleaseCondition`・`ReleaseMessage`)をまとめた`[Serializable]`なプレーンクラスで、[EnemyDataAsset](../クラス設計/EnemyDataAsset.md)のフィールドとしてInspectorに並ぶ。

**「ストッパー無し」の表現方法**には`ReleaseCondition == null`を使う。Unityは`[Serializable]`なクラス型フィールドをnullのまま保持しないため、`HpStopperSetting`そのもののnull判定では「未設定」を表現できない。一方で`ScriptableObject`参照である`ReleaseCondition`は未設定のままnullを取れるので、こちらを判定に使っている。「解除条件が無いストッパー(=絶対に解除されない)」は仕様として不要と判断したため、この兼用で困る場面は無い。

[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)は解除条件の抽象基底クラス。`[CreateAssetMenu]`は付けず、アセットとして作成されるのは派生クラス側のみ([StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md)と同じ方針)。公開するのは`ShouldRelease(owner, attack)`1つだけで、派生クラスはこれをオーバーライドして条件を書く。

```csharp
public abstract class HpStopperReleaseCondition : ScriptableObject
{
    // 受けた攻撃の情報を見て、解除条件を満たしていればtrueを返す。HpStopperが被弾のたびに呼ぶ
    public abstract bool ShouldRelease(CharacterStatus owner, HpStopperAttackInfo attack);
}
```

第2引数の[HpStopperAttackInfo](../クラス設計/HpStopperAttackInfo.md)は、受けた攻撃の`AttributeType`と`AttackType`だけを持つ小さな`readonly struct`。[AbilityDataAsset](../クラス設計/AbilityDataAsset.md)そのものを渡さないのは、解除条件が参照してよい情報を属性2つに絞り、アビリティの威力・対象種別といった無関係な情報へ手が届かないようにするため。

[AttackAttributeReleaseCondition](../クラス設計/AttackAttributeReleaseCondition.md)は派生クラスの実装例で、指定した属性・攻撃タイプの攻撃を受けたら解除する。`AttributeType`と`AttackType`はそれぞれ「判定に使うかどうか」のbool付きで持ち、片方だけの指定(例:「攻撃タイプは問わず火属性なら解除」)も、両方指定したAND判定もできる。

`AttributeType`には`None`があるので「未指定」を`None`で表現することもできるが、`AttackType`側には該当する値が無い(`Melee`/`Ranged`/`Magic`の3値のみ)。両者で表現方法が食い違うと設定時に迷うため、どちらもboolフラグで揃えている。

## ランタイム層(Model)
[HpStopper](../クラス設計/HpStopper.md)はストッパーのランタイム状態(`StopHp`・`ReleaseMessage`・`IsReleased`・`HasPendingRelease`)を保持するプレーンC#クラス。[CharacterStatus](../クラス設計/CharacterStatus.md)が`HpStopper`プロパティとして1つだけ保持し、ストッパーを持たない味方・敵ではnullのままになる。

[CharacterStatus](../クラス設計/CharacterStatus.md).`ApplyDamage`は、従来の「0未満にならないようクランプ」を「HP下限値でクランプ」に一般化する。下限値は[HpStopper](../クラス設計/HpStopper.md).`GetHpFloor()`が返し、ストッパー未設定または解除済みなら0になるため、ストッパーを持たないキャラクターの挙動は従来と変わらない。

```csharp
// ダメージ量(正の値)を受け取り、HP下限値を下回らないようクランプしてHPへ反映する。
// 下限値はHPストッパー未設定・解除済みなら0、発動中ならStopHp。
public void ApplyDamage(int amount)
{
    // 既にHPが下限値より低い場合にダメージで回復してしまわないよう、現在HPも下限の候補に含める
    var lowerBound = Math.Min(HpStopper?.GetHpFloor() ?? 0, _currentHp.CurrentValue);
    _currentHp.Value = Math.Max(lowerBound, _currentHp.CurrentValue - amount);
}
```

`Math.Min`で現在HPを下限の候補に含めているのは、`StopHp`より低いHPの状態でストッパーが有効になっている場合(テストで`SetCurrentHp`を使って組んだ状態など)に、ダメージを与えたはずがHPが`StopHp`まで**増える**という逆転が起きるのを防ぐため。

`SetCurrentHp`はテスト用のセットアップ経路なのでストッパーの影響を受けず、従来通り0〜`MaxHp`のクランプのみを行う。

[BattleMemberManager](../クラス設計/BattleMemberManager.md).`BuildCharacters`は、敵の[CharacterStatus](../クラス設計/CharacterStatus.md)を組み立てる際に[EnemyDataAsset](../クラス設計/EnemyDataAsset.md).`HpStopper`から[HpStopper](../クラス設計/HpStopper.md)インスタンスを生成して代入する。`ReleaseCondition`が未設定ならnullを代入し、ストッパー無しとして扱う。プレイヤー側は生成しない(今回は敵専用のギミックのため)。

## 解除判定の流れ(予約 → 確定の2段構え)
解除は「予約」と「確定」の2段階に分かれている。**解除の契機になった攻撃のダメージ自体はストッパーに止められ、通るのは次の攻撃から**という仕様を満たすためで、条件を満たした瞬間に`IsReleased`を立ててしまうと、同じアビリティのダメージが下限を割り込んでしまう。

1. **予約** — [HpStopperManager](../クラス設計/HpStopperManager.md)が[AbilityMotionState](../クラス設計/AbilityMotionState.md).`OnMotionRequested`を購読し、そのアビリティの攻撃対象に含まれる敵のうち未解除のストッパーを持つものについて`ShouldRelease`を評価する。満たしていれば`HasPendingRelease`を立てるだけで、`IsReleased`はまだ`false`のまま。`OnMotionRequested`はダメージがHPへ反映される前に発火するため、この時点ではまだ下限値は`StopHp`のままになる。
2. **確定** — [BattleLoop](../クラス設計/BattleLoop.md)がモーション完了(`OnMotionFinished`)を待った後、[HpStopperManager](../クラス設計/HpStopperManager.md).`CommitPendingReleases()`を明示的に呼ぶ。ここで初めて`IsReleased`が`true`になり、以降のダメージは下限0でクランプされる。

確定を[BattleLoop](../クラス設計/BattleLoop.md)からの明示的な呼び出しにしているのは、`OnMotionFinished`を[BattleLoop](../クラス設計/BattleLoop.md)自身も購読しており、両者が同じイベントを購読すると購読順に依存して「確定が先か、ターン進行が先か」が変わってしまうため。呼び出し順をコード上で読み取れる形にしてある。

解除判定に必要な`AttributeType`・`AttackType`は`AbilityMotionRequest`が運ぶ。従来この構造体は`ActorId`/`AbilityName`/`MotionStateName`/`Hits`しか持っていなかったため、この2つを追加する([AbilityMotionState](../クラス設計/AbilityMotionState.md)参照)。攻撃対象の一覧は`Hits`の`TargetDamages`から取れるので、対象の受け渡しのために別のフィールドは足していない。

## 解除通知演出
ストッパーが解除された瞬間、プレイヤーにそれを伝えるメッセージを4.5秒間表示し、その間ターン進行を止める。ターンアイコンの左シフトはこの演出が終わってから始まる。

[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)がModel側の窓口で、[TotalDamagePopupState](../クラス設計/TotalDamagePopupState.md)や`BattleIntroState`と同じ「Modelが要求を出し、Viewが演出して完了を通知し返す」形を踏襲している。表示すべきメッセージはキューで持ち、複数体のストッパーが同じアビリティで同時に解除された場合は1件ずつ順番に表示する。全件の表示が終わるまで`IsPlaying`が`true`であり続ける。

**同時解除時、メッセージ同士が重なって表示されることはない。** キューは「Viewが表示完了(`NotifyNoticeFinished`)を返すまで次のメッセージを発火しない」という形で排他制御されているため、複数体が同時に解除されても表示自体は必ず1件ずつ・順番になる(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで確認)。そのうえで、1件目が消えてから2件目が表示され始めるまでに1秒の間隔(`_stopperReleaseNoticeGapSeconds`)を設け、A→B→Cが間髪入れずに切り替わって見づらくなることを避けている。この間隔は[FieldCharacter_ParentView](../クラス設計/FieldCharacter_ParentView.md)側が`NotifyNoticeFinished`を呼ぶタイミングを遅らせることで実現しており、[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)自体はこの間隔の存在を知らない。

**通知は終了時合計ダメージポップアップが画面から消えてから表示する。** 合計ダメージポップアップ([DamagePopup_ParentView](../クラス設計/DamagePopup_ParentView.md))も解除通知も同じ`AbilityMotionState.OnMotionFinished`を起点に表示され始めるため、待たずに表示すると両者が同時に重なって見える(チケット[#176](https://app.notion.com/p/3dd5414bc8b781c99370d55371b7e243)のレビューで指摘)。[Turn_ParentView](../クラス設計/Turn_ParentView.md)がターンアイコンの退場演出開始を合計ダメージポップアップの消滅まで待っているのと同じ理由・同じ考え方。

[HpStopperReleaseNoticeState](../クラス設計/HpStopperReleaseNoticeState.md)自体は[TotalDamagePopupState](../クラス設計/TotalDamagePopupState.md)を知らない。待ち合わせの責務は[BattleLoop](../クラス設計/BattleLoop.md)に置いた。[BattleLoop](../クラス設計/BattleLoop.md)は元々複数の演出完了通知をUniTaskでラップして直列に待つ役割を持っており(`WaitForMotionFinishedAsync`などと同じ形)、そこに1つ待機ステップを足すだけで済む。[HpStopperManager](../クラス設計/HpStopperManager.md).`CommitPendingReleases()`はストッパーの解除確定だけを行い、確定した敵の`ReleaseMessage`一覧を返すところまでに責務をとどめ、実際に`RequestNotice`を呼んで表示を開始するタイミングの制御は[BattleLoop](../クラス設計/BattleLoop.md)に委ねている。

[BattleLoop](../クラス設計/BattleLoop.md)は、`CommitPendingReleases()`が返したメッセージ一覧が1件以上あるときだけ、まず`TotalDamagePopupState.IsVisible`が`false`になるのを待ち(`WaitForTotalDamagePopupGoneAsync`。表示中でなければ待たずに素通りする)、そのうえで各メッセージを`RequestNotice`してから`IsPlaying`が`false`に戻るのを待つ。待つ位置は`TurnManager.EndTurn(actor)`の**直前**。ターンアイコンの退場・左シフトは`EndTurn`→`RefreshUpcomingTurns`を起点に[Turn_ParentView](../クラス設計/Turn_ParentView.md)が走らせるため、`EndTurn`より前で止めれば「演出が終わってからターンアイコンがずれる」という要求がそのまま満たされる。

```csharp
if (actor.Team == CharacterTeam.Player)
{
    await ExecutePlayerTurnAsync(actor, cancellation);
}
else
{
    await ExecuteEnemyTurnAsync(actor, cancellation);
}

// HPストッパーの解除をここで確定させる。解除が発生した場合は、終了時合計ダメージポップアップが
// 消えるのを待ってから通知メッセージを表示し、表示が終わるまでターン進行を止める
// (EndTurnより前で止めることで、ターンアイコンの左シフトが演出の後になる)
var releaseMessages = _hpStopperManager.CommitPendingReleases();
if (releaseMessages.Count > 0)
{
    await WaitForTotalDamagePopupGoneAsync(cancellation);

    foreach (var message in releaseMessages)
    {
        _hpStopperReleaseNoticeState.RequestNotice(message);
    }

    await WaitForStopperReleaseNoticeAsync(cancellation);
}

_turnManager.EndTurn(actor);
```

View側は[FieldCharacter_ParentView](../クラス設計/FieldCharacter_ParentView.md)が担当する。アビリティ名ポップアップの表示先(`_abilityNameUiRoot`)と表示位置(`_abilityNameAnchoredPosition`)を既に持っており、通知メッセージも同じ位置に出すため、別Viewを新設せずここに同居させる。生成するプレハブはアビリティ名ポップアップ(`AbilityNameObject`)と同じ構成で、貼り付けるスクリプトだけ[HpStopperReleaseNotice_View](../クラス設計/HpStopperReleaseNotice_View.md)に差し替えたものを新規に用意する。

表示秒数は`_stopperReleaseNoticeSeconds`(既定値4.5)としてInspectorから調整できるようにし、アビリティ名ポップアップの`_abilityNameDisplaySeconds`とは別フィールドにする。メッセージ間の間隔`_stopperReleaseNoticeGapSeconds`(既定値1)も同様にInspectorで調整できる独立したフィールドにする。両方とも実機での検証(A9)時に見え方を確認したうえで最終値を調整する想定の初期値。

## スコープ外
- **ダメージ表示への反映。** [AbilityMotionState](../クラス設計/AbilityMotionState.md)の`OnHit`/`OnMotionFinished`が通知するダメージ量は計算上の値のままとし、クランプは[CharacterStatus](../クラス設計/CharacterStatus.md)のHP反映だけに閉じる。結果として、ストッパー発動中はダメージポップアップの数値とHPバーの減少量が一致しない状態になるが、これは意図した仕様。
- **ストッパー発動中であることの常時表示。** HPバー上にギミックの存在を示すアイコンなどは今回実装しない。実装するのは解除された瞬間の通知演出のみ。
- **被弾回数・累計ダメージによる解除。** 今回の[AttackAttributeReleaseCondition](../クラス設計/AttackAttributeReleaseCondition.md)は「条件に合う攻撃を1回受けたら解除」のみ。回数や累計量を条件にする場合は[HpStopper](../クラス設計/HpStopper.md)側にカウンタが必要になる。
- **バフ・デバフによる解除。** 解除条件が見るのは受けた攻撃の属性のみで、[StatusEffectManager](../クラス設計/StatusEffectManager.md)は参照しない。
- **ターン経過による解除。** [TurnManager](../クラス設計/TurnManager.md).`TurnEnded`は購読しない。被弾を伴わない解除条件は扱えない。
- **1体に複数段階のストッパーを持たせること。** 1体につき[HpStopper](../クラス設計/HpStopper.md)は1つまで。
- **1体に複数の解除条件を持たせること。** AND/ORの組み合わせが必要になった場合は、[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)の派生クラス内でその論理ごと記述する。
- **解除されたストッパーの再発動。** `IsReleased`は一度trueになったら戻らない。
- **味方へのHPストッパー付与。** [BattleMemberManager](../クラス設計/BattleMemberManager.md)は敵側にのみ[HpStopper](../クラス設計/HpStopper.md)を生成する。[CharacterStatus](../クラス設計/CharacterStatus.md)側の仕組み自体は陣営を問わないため、必要になれば`PlayerDataAsset`側に同じ設定を足すだけで済む。
