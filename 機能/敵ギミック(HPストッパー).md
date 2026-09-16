# 敵ギミック(HPストッパー)

## 概要
敵のHPが指定した下限値まで減ったらそこで止まり、解除条件を満たすまでそれ以上減らなくなる(=倒せなくなる)ギミック。チケット[#175](https://app.notion.com/p/3dd5414bc8b781579518fb17ca5e502c)で実装され、ミッションギミック全般を扱う親チケット[#170](https://app.notion.com/p/3d65414bc8b7800b8108f413a61f5dfe)配下の最初の1つにあたる。

ストッパー本体(HP下限へのクランプ・解除状態の保持・解除判定の駆動)は共通クラスとして1箇所に実装し、**敵ごとに変わるのは解除条件だけ**になるよう切り出してある。解除条件は抽象ScriptableObject[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)を継承した派生クラスとして個別に記述し、アセットとして[EnemyDataAsset](../クラス設計/EnemyDataAsset.md)から参照する。この「抽象ScriptableObject + 派生クラスで個別ロジック」という構成は、[AbilityDataAsset](../クラス設計/AbilityDataAsset.md).`ApplyAdditionalEffect`や[StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md).`OnApplied`で既に使われているパターンを踏襲したもの。

```mermaid
sequenceDiagram
    participant BMM as BattleMemberManager
    participant Enemy as EnemyDataAsset
    participant CS as CharacterStatus
    participant Exec as AbilityExecutor
    participant SEM as StatusEffectManager
    participant AMS as AbilityMotionState
    participant HSM as HpStopperManager
    participant Cond as HpStopperReleaseCondition
    participant TM as TurnManager

    Note over BMM,TM: ここからNo.175のスコープ

    BMM->>Enemy: HpStopper(HpStopperSetting)を読む
    BMM->>CS: ReleaseConditionが設定済みならHpStopperを生成して代入

    Exec->>SEM: TriggeredDebuffs を TryApply
    Exec->>AMS: RequestMotion(hits)
    AMS->>HSM: OnMotionRequested 通知
    activate HSM
    HSM->>Cond: ShouldRelease(owner, statusEffectManager)
    Cond-->>HSM: 条件を満たすなら true
    HSM->>CS: HpStopper.TryRelease で解除(IsReleased = true)
    deactivate HSM

    AMS->>CS: ApplyDamage(damage)
    activate CS
    CS->>CS: 未解除ならStopHp、解除済みなら0を下限にクランプ
    deactivate CS

    TM->>HSM: TurnEnded(actor) 発火
    activate HSM
    HSM->>Cond: ShouldRelease(owner, statusEffectManager)
    Cond-->>HSM: 条件を満たすなら true
    HSM->>CS: HpStopper.TryRelease で解除
    deactivate HSM

    Note over BMM,TM: ここまでNo.175のスコープ
```

## クラス図
```mermaid
classDiagram
    class HpStopperReleaseCondition {
        <<abstract>>
        +ShouldRelease(owner, statusEffectManager) bool
    }
    class DebuffAppliedReleaseCondition {
        -DebuffDataAsset _requiredDebuff
        +ShouldRelease(owner, statusEffectManager) bool
    }
    class HpStopperSetting {
        +int StopHp
        +HpStopperReleaseCondition ReleaseCondition
    }
    class EnemyDataAsset {
        +string _informationText
        +List~AbilityDataAsset~ Abilities
        +HpStopperSetting HpStopper
    }
    class HpStopper {
        +int StopHp
        +bool IsReleased
        +TryRelease(owner, statusEffectManager) bool
        +GetHpFloor() int
    }
    class CharacterStatus {
        +int MaxHp
        +HpStopper HpStopper
        +ApplyDamage(amount)
    }
    class HpStopperManager {
        -EvaluateAll()
    }
    class BattleMemberManager {
        +IReadOnlyList~CharacterStatus~ Characters
    }
    class AbilityMotionState {
        +OnMotionRequested: Observable~AbilityMotionRequest~
        +NotifyHit()
    }
    class TurnManager {
        +TurnEnded: Action~CharacterStatus~
    }
    class StatusEffectManager {
        +GetBuffState(characterId) ICharacterBuffState
    }

    HpStopperReleaseCondition <|-- DebuffAppliedReleaseCondition
    HpStopperSetting --> HpStopperReleaseCondition : ReleaseCondition
    EnemyDataAsset *-- HpStopperSetting : HpStopper
    CharacterStatus o-- HpStopper : HpStopper
    HpStopper --> HpStopperReleaseCondition : ShouldRelease()
    BattleMemberManager --> CharacterStatus : HpStopperを生成して代入
    HpStopperManager --> BattleMemberManager : Characters
    HpStopperManager --> HpStopper : TryRelease()
    HpStopperManager ..> AbilityMotionState : OnMotionRequested購読
    HpStopperManager ..> TurnManager : TurnEnded購読
    HpStopperManager --> StatusEffectManager : 解除条件へ引き渡す
    DebuffAppliedReleaseCondition --> StatusEffectManager : GetBuffState()
```

## データ定義層(MasterSO)
[HpStopperSetting](../クラス設計/HpStopperSetting.md)は、1体の敵のHPストッパー設定(`StopHp`と`ReleaseCondition`)をまとめた`[Serializable]`なプレーンクラスで、[EnemyDataAsset](../クラス設計/EnemyDataAsset.md)のフィールドとしてInspectorに並ぶ。

**「ストッパー無し」の表現方法**には`ReleaseCondition == null`を使う。Unityは`[Serializable]`なクラス型フィールドをnullのまま保持しないため、`HpStopperSetting`そのもののnull判定では「未設定」を表現できない。一方で`ScriptableObject`参照である`ReleaseCondition`は未設定のままnullを取れるので、こちらを判定に使っている。「解除条件が無いストッパー(=絶対に解除されない)」は仕様として不要と判断したため、この兼用で困る場面は無い。

[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)は解除条件の抽象基底クラス。`[CreateAssetMenu]`は付けず、アセットとして作成されるのは派生クラス側のみ([StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md)と同じ方針)。公開するのは`ShouldRelease(owner, statusEffectManager)`1つだけで、派生クラスはこれをオーバーライドして条件を書く。

```csharp
public abstract class HpStopperReleaseCondition : ScriptableObject
{
    // 解除条件を満たしていればtrueを返す。HpStopperManagerが解除判定タイミングごとに呼ぶ
    public abstract bool ShouldRelease(CharacterStatus owner, StatusEffectManager statusEffectManager);
}
```

引数の渡し方は、コンテキストオブジェクトを新設せず依存を直接引数で渡す形にした。[StatusEffectDataAsset](../クラス設計/StatusEffectDataAsset.md).`OnApplied(target, statusEffectManager)`と同じ形であり、条件側が必要とする情報が増えた時点で引数を足せばよいと判断したため。

[DebuffAppliedReleaseCondition](../クラス設計/DebuffAppliedReleaseCondition.md)は派生クラスの実装例で、指定したデバフが対象に付与されていたら解除する。既存の[StatusEffectManager](../クラス設計/StatusEffectManager.md).`GetBuffState(characterId)`が返す`ICharacterBuffState`の`HasDebuff`をそのまま使う。

## ランタイム層(Model)
[HpStopper](../クラス設計/HpStopper.md)はストッパーのランタイム状態(`StopHp`と`IsReleased`)を保持するプレーンC#クラス。[CharacterStatus](../クラス設計/CharacterStatus.md)が`HpStopper`プロパティとして1つだけ保持し、ストッパーを持たない味方・敵ではnullのままになる。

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

## 解除判定の駆動(HpStopperManager)
[HpStopperManager](../クラス設計/HpStopperManager.md)は、解除条件の評価タイミングを一元的に駆動するModel。[CharacterStatus](../クラス設計/CharacterStatus.md)自身に評価させない理由は、条件が[StatusEffectManager](../クラス設計/StatusEffectManager.md)などの他Modelを必要とするのに対し、[CharacterStatus](../クラス設計/CharacterStatus.md)は他のシステムへの依存を持たない純粋な状態保持クラスとして保たれており、そこにマネージャ参照を持ち込みたくないため。

評価タイミングは以下の2つ。

- **[AbilityMotionState](../クラス設計/AbilityMotionState.md).`OnMotionRequested`** — [AbilityExecutor](../クラス設計/AbilityExecutor.md).`Execute`はデバフ付与・`ApplyAdditionalEffect`を済ませてから`RequestMotion`を呼ぶため、この通知は「アビリティの付随効果が反映済み・ダメージはまだHPに未反映」という位置にあたる。ここで評価することで、「解除条件のデバフを付けるアビリティ」がその同じアビリティのダメージから解除後の扱いになる。
- **[TurnManager](../クラス設計/TurnManager.md).`TurnEnded`** — ターン経過を条件にする派生クラス向けの定期評価点。[StatusEffectManager](../クラス設計/StatusEffectManager.md)が持続ターン減算に使っているのと同じイベント。

どちらのタイミングでも、全キャラクターの[HpStopper](../クラス設計/HpStopper.md)に対して`TryRelease`を呼ぶ。`TryRelease`は解除済みなら即座に何もしないため、繰り返し呼ばれても副作用は無い。

[HpStopperManager](../クラス設計/HpStopperManager.md)はコンストラクタで購読を行うだけで、他のクラスから依存注入されない。そのため[BattleLifetimeScope](../クラス設計/BattleLifetimeScope.md)では`Register`だけでは構築されず、`builder.RegisterBuildCallback(resolver => resolver.Resolve<HpStopperManager>())`で明示的に構築を強制する必要がある(`BattlePauseCursorSystem`・`BattleResultManager`と同じ扱い)。

## スコープ外
- **Viewでの表示。** ストッパー発動中であることを示すUI・演出は今回実装しない。
- **ダメージ表示への反映。** [AbilityMotionState](../クラス設計/AbilityMotionState.md)の`OnHit`/`OnMotionFinished`が通知するダメージ量は計算上の値のままとし、クランプは[CharacterStatus](../クラス設計/CharacterStatus.md)のHP反映だけに閉じる。結果として、ストッパー発動中はダメージポップアップの数値とHPバーの減少量が一致しない状態になるが、これは意図した仕様。
- **1体に複数段階のストッパーを持たせること。** 1体につき[HpStopper](../クラス設計/HpStopper.md)は1つまで。
- **1体に複数の解除条件を持たせること。** AND/ORの組み合わせが必要になった場合は、[HpStopperReleaseCondition](../クラス設計/HpStopperReleaseCondition.md)の派生クラス内でその論理ごと記述する。
- **解除されたストッパーの再発動。** `IsReleased`は一度trueになったら戻らない。
- **ヒット単位での解除判定。** 「ストッパー発動中にN回被弾したら解除」のようにヒットごとの評価を要する条件は扱えない。必要になった時点で[HpStopperManager](../クラス設計/HpStopperManager.md)に`OnHit`の購読を足す。
- **味方へのHPストッパー付与。** [BattleMemberManager](../クラス設計/BattleMemberManager.md)は敵側にのみ[HpStopper](../クラス設計/HpStopper.md)を生成する。[CharacterStatus](../クラス設計/CharacterStatus.md)側の仕組み自体は陣営を問わないため、必要になれば`PlayerDataAsset`側に同じ設定を足すだけで済む。
