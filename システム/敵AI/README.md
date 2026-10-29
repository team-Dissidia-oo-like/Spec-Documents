# 敵AI（土台）

## 関連ページ
- [発動条件](発動条件.md) — 条件付きアビリティの「条件」の個別実装（倒せる・火弱点など）
- [設計判断: 敵AI（土台）](../../設計判断/敵AI/README.md) — このシステムで何をなぜ決めたか（3件・うち不可逆0件）
- [設計判断: 横断](../../設計判断/横断.md) — 「抽象ScriptableObject + 派生クラス」というパターンの出どころ
- [システム: アビリティ実行](../アビリティ実行.md) — 選んだアビリティを実際に実行する側。ダメージ計算式もこちら
- [システム: ターン進行](../ターン進行.md) — 敵の手番を渡してくる側（`BattleLoop`）
- コード: `Battle/Models/System/EnemyAI/`, `MasterSO/Ability/ActivationConditions/`

## 概要
敵の手番に、どのアビリティを誰に使うかを決める。[ticket-215](https://app.notion.com/p/3f95414bc8b781c5be26e1c35666332c)で、それまでの「使えるアビリティの先頭を、相手の先頭に撃つ」だけの簡易AI（ticket-104）を置き換えた。
**決めるのは「どのアビリティを・誰に」まで。** 実行・ダメージ計算・モーションは[アビリティ実行](../アビリティ実行.md)が担う。

| 配下 | 中身 |
|---|---|
| [発動条件](発動条件.md) | 「倒せる」「火弱点の相手がいる」など、条件付きアビリティの条件4種 |

## ゲームとしての仕様
- 敵のアビリティには、**発動条件が付いたもの**と付いていないものがある。どちらを持つかは[エネミーアビリティDB](https://app.notion.com/p/2705414bc8b780b5b94befebf1fb305e)のとおり。
- 敵は手番のたびに、次の順で使うアビリティを決める。
  1. 使えないアビリティ（必要なバフが無いもの）は候補から外す。
  2. **発動条件が成立しているアビリティがあれば、それを優先して使う。** 複数成立していれば、その中から等確率で選ぶ。
  3. 成立しているものが無ければ、**発動条件の無いアビリティから等確率で選ぶ。**
  4. どれも無ければ何もしない（手番は終わる）。
- **発動条件が複数付いたアビリティは、すべて成立したときだけ使う**（オイルがこの形）。
- 発動条件が成立していないアビリティは、条件付きなので「条件なし」の候補にも入らない。つまり使われない。
- 単体攻撃の対象は、**生きている相手から等確率で選ぶ。** 味方1人が対象のアビリティなら、生きている味方（自分を含む）から等確率で選ぶ。全体対象のアビリティと、1発ごとに相手を選び直すアビリティ（`RandomOpponent`。選ぶのは[アビリティ実行](../アビリティ実行.md)）は対象を選ばない。
- 発動条件を見るのは、その手番が始まった時点の状態。

## 全体の流れ

```mermaid
sequenceDiagram
    participant BLoop as BattleLoop
    participant Sel as EnemyAbilitySelector
    participant Cond as 発動条件（派生アセット）
    participant Rand as IRandomSource
    participant Exec as AbilityExecutor

    BLoop->>Sel: Select(行動者, 全キャラ, context)
    Sel->>Sel: IsUsable で使えないものを外す
    Sel->>Cond: IsSatisfied(AbilityActivationContext)（条件付きのものだけ）
    Cond-->>Sel: 成立したか
    Sel->>Rand: 候補から1つ選ぶ
    Sel->>Rand: 単体対象なら生存者から1人選ぶ
    Sel-->>BLoop: EnemyAction(アビリティ, 対象) または null
    BLoop->>Exec: Execute(アビリティ, …, 対象)
```

## 登場クラス
| クラス | 層 | 何をするか |
|---|---|---|
| `EnemyAbilitySelector` | Model | 敵の手番に使うアビリティと対象を決める。上の仕様の1〜4と対象選びを行う |
| `EnemyAction` | Model | 選んだ結果。アビリティと対象（全体対象なら null） |
| `IRandomSource` / `SystemRandomSource` | Model | 等確率で1つ選ぶための乱数。テストでは結果を固定した実装に差し替える |
| `AbilityActivationContext` | Model | 発動条件の判定材料。行動者・判定中のアビリティ・生きている相手の一覧・`IAbilityContext` |
| `AbilityActivationConditionDataAsset` | MasterSO（抽象） | 発動条件の土台。`IsSatisfied(AbilityActivationContext)` だけを持つ。個別は[発動条件](発動条件.md) |
| `AbilityDataAsset` | MasterSO | 発動条件の配列 `ActivationConditions` を持つ。空なら条件なし（→ D-153） |
| `AbilityExecutor` | Model | 1発のダメージ計算（`PredictDamagePerHit`）を公開し、「倒せる」の判定と実行で同じ式を使う（→ D-155） |
| `BattleLoop` | Model | 敵の手番で `EnemyAbilitySelector` に決めさせ、結果を `AbilityExecutor` に渡す。null なら何もしない |

## 気をつける点
- **発動条件を見るのは敵AIだけ。** プレイヤーのアビリティに `ActivationConditions` を設定しても、メニューの使用可否には影響しない。使用可否は `RequiredBuffs`（`IsUsable`）の役目で、発動条件とは別物。
- **使用可否（`IsUsable`）が先、発動条件が後。** 使えないアビリティは条件が成立していても選ばれない。
- **`ActivationConditions` が未設定（null）でも空でも、条件なしとして扱う。** 既存のアビリティアセットはこの欄を持たない（null）まま動く。
- `BattleLoop` は `EnemyAbilitySelector` を省略可能な引数で受け取り、省略時は `SystemRandomSource` を使うものを自分で作る。既存のテストが `BattleLoop` を直接作っているため。本番はVContainerから注入する。
- 判定に使う相手の一覧は、**生きている相手だけ。** 戦闘不能のキャラは数にも対象にも入らない。

## やらないこと
- アビリティごとの出現率（重み）。等確率のみ（重みが必要になったら `AbilityDataAsset` か発動条件側に重みの欄を足す）
- 発動条件の「どれか1つ成立」（OR）。すべて成立（AND）のみ（→ D-154）
- 単体攻撃の狙い分け（HPが低い相手を狙う、弱点を突くなど）。対象は常に等確率
- 敵同士の連携・前の手番の記憶

## テストで保証されている挙動
乱数は `IRandomSource` を固定値を返すものに差し替え、返す添字を0から候補数-1まで変えて、選ばれる結果が候補と1対1になることで「等確率」を確かめている。

- `EnemyAbilitySelector_Test` — 使えないアビリティは条件が成立していても選ばれず、条件の判定もされないこと。成立した条件付きが条件なしより優先され、複数あればその中から等確率で選ばれること。無ければ条件なしから等確率で、不成立の条件付きは候補に入らないこと。どれも無ければ null。条件が複数ならすべて成立したときだけ選ばれること。条件に渡る判定材料（行動者・判定中のアビリティ・生きている相手だけ）。単体・味方単体・全体の対象選び。
- `BattleLoop_EnemyAI_Test` — 敵の手番で、`EnemyAbilitySelector` が選んだアビリティと対象がそのまま実行されること。null なら何もしないこと。
- 発動条件4種と実アセットの設定は[発動条件](発動条件.md)のテスト節。
- 実機では、トライオン・モリコーの手番でアビリティと対象がランダムに変わり、オイル（序盤）・とびつく（倒せるとき）が条件どおり使われることを確認した。
