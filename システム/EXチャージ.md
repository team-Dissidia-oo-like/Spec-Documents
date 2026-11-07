# EXチャージ

## 関連ページ
- [設計判断: EXチャージ](../設計判断/EXチャージ.md) — このシステムで何をなぜ決めたか（5件・うち不可逆0件）
- [設計判断: 横断](../設計判断/横断.md) — 共通処理になっていないのに同じことを繰り返している判断
- [システム: アビリティ実行](アビリティ実行.md) — 使えるかの判定（`IsUsable`）と、被ダメージの合計を流すモーション要求の側。回数制限（使用回数）はあちら
- [システム: ターン進行](ターン進行.md) — 手番を回す `BattleLoop`。行動のチャージとEX使用時のリセットを呼ぶ
- [システム: 戦闘メニュー・入力](戦闘メニュー・入力.md) — アビリティ一覧の要素（`AbilitySelectElement`）を作る側
- [システム: マスターデータ](マスターデータ.md) — 必要量（`ChargeRequired`）を持つ `AbilityDataAsset`
- コード: `Battle/Models/System/ExCharge/`, `MasterSO/ExCharge/`, `Battle/Views/ChildViews/AbilitySelect_ChildView.cs`

## 概要
EXアビリティを「溜まるまで使えない」ようにする仕組み。チャージの量を数え、溜まったかで使用可否を決め、アビリティ一覧に円形のゲージで出す。
**チャージの残量と増減は `ExChargeManager`、どのアビリティにチャージが要るかと必要量は `AbilityDataAsset.ChargeRequired`、増え方の共通の数値は `ExChargeSettingsDataAsset` が持つ。**
回数制限（使用回数）とは別の仕組みで、EXは回数が無制限のまま（→ [D-207](../設計判断/アビリティ実行.md)）。

## ゲームとしての仕様
- **EXアビリティはチャージが溜まるまで使えない。** 溜まっていなければ一覧でグレーになり、確定できない（使用条件を満たさないときと同じ。→ [D-146](../設計判断/アビリティ実行.md)）。
- 必要量はEXアビリティごとに決める。今はどのEXも200。
- **戦闘開始時は必要量の半分（50%）から始まる。** 戦闘をまたいで持ち越さない。今の数値では、自分の行動5回で使えるようになる。
- **EXを使うと0に戻る。** 必要量を超えて溜まった分は捨てる（満タンで止まる）。

### 溜まり方
- **行動**: 自分の手番でEX以外のアビリティを使うたびに +20。追加ターンの行動も1回と数える。
  - **EXを使った手番・反撃・トラップ・風の恵みの回復では溜まらない。**
- **被ダメージ**: 1つの技で受けたダメージの合計で1回だけ計算する（多段攻撃でもヒットごとには足さない）。
  - 最大HPの1%につき +1（最大HPの10%なら +10）。端数は切り捨て。
  - **1回で増えるのは +10 まで**（行動1回の半分）。最大HPの10%以上のダメージはすべて +10。**基本は自分の行動で溜め、被ダメージは補助。**
  - **合計ダメージが最大HPの5%に満たなければ溜まらない。** ダメージ0のときも溜まらない。
  - 敵の技・反撃・トラップなど、受けたダメージの出どころは問わない。回復では溜まらない。
- 行動の量・被ダメージの係数・上限・下限・開始時の割合は全キャラ共通。キャラごとには変えない。

### 表示
- **アビリティ一覧のパネル右上（使用回数を出している位置）に、「EX」の文字が入った円形のゲージを出す。** 上から時計回りに、溜まった割合だけ塗られる。
- 満タンになるとゲージが光る。
- チャージの要らないアビリティにはゲージを出さない。
- 表示する値は、一覧が出た時点の1回だけ読む（使用可否と同じ）。一覧を開いている間に増えることは無い。
- 憑依斬のようにすり替わるEXは、一覧に並ぶ元のアビリティ（憑依斬）で1つのチャージを数える。裏返った後のパネルにも同じゲージを出す（→ D-263）。

## 全体の流れ

```mermaid
sequenceDiagram
    participant BLoop as BattleLoop
    participant Menu as BattleMenuManager
    participant Exec as AbilityExecutor
    participant Motion as AbilityMotionState
    participant ExMgr as ExChargeManager
    participant View as AbilitySelect_ChildView

    BLoop->>Menu: StartSelection(actor, context)
    Menu->>ExMgr: context越しに残量を読む（IsUsable・ゲージの割合）
    Menu-->>View: AbilitySelectElement（ChargeRatio）
    View->>View: 円形ゲージを塗る（溜まっていなければグレー）
    BLoop->>Exec: Execute(選んだアビリティ)
    BLoop->>ExMgr: NotifyAbilityUsed(actor, 選んだアビリティ)
    Note over ExMgr: EXなら0に戻す<br/>それ以外なら行動のぶん足す
    Motion-->>ExMgr: OnMotionFinished(対象ごとの合計ダメージ)
    Note over ExMgr: 下限未満は足さない<br/>上限で切って足す
```

## 登場クラス
| クラス | 層 | 何をするか |
|---|---|---|
| `ExChargeManager` | Model | 戦闘ごとのチャージ残量を（キャラID, アビリティ）の組で持ち、行動・被ダメージで増やし、EX使用で0に戻す。被ダメージは `AbilityMotionState.OnMotionFinished` を購読して足す（→ D-259・D-261） |
| `ExChargeSettingsDataAsset` | MasterSO | 行動の量・被ダメージの係数・上限・下限（最大HPに対する%）・開始時の割合。全キャラ共通の1つのアセット（`BattleData/ExChargeSettings.asset`）を `BattleLifetimeScope` から渡す。未設定なら既定値で動く |
| `AbilityDataAsset` | MasterSO | 必要量（`ChargeRequired`。0=チャージ無し）を持つ。`IsUsable` は溜まっていなければ使えないとする（→ D-260） |
| `IAbilityContext`／`AbilityContext` | Model | 使用者のチャージ残量を `IsUsable`・メニューへ渡す窓口 |
| `BattleLoop` | Model | 手番の技を実行した直後に `NotifyAbilityUsed` を呼ぶ（→ D-262） |
| `BattleMenuManager`／`AbilitySelectElement` | Model | 一覧を作るときにチャージの割合（`ChargeRatio`。チャージ無しならnull）を要素に入れる |
| `AbilitySelect_ChildView` | View | 円形ゲージ（Filled・Radial360の `Image`）の塗りと、満タン時の光を出す。使えないときは、ゲージの子の `Graphic`（光以外）をまとめてグレーにする |

## 気をつける点
- **すり替わり先（憑依斬（青龍）・（濡鳥））の `ChargeRequired` は0のままにする。** チャージを持つのは一覧に並ぶ元のアビリティだけ（→ D-263）。
- **`MaxUses` と `ChargeRequired` を両方設定しない。** 残り回数のテキストとゲージが同じ位置に重なる。
- 被ダメージで足す量は、計算上のダメージ（`AbilityHitTargetDamage.Damage`）で決める。HPが残り少ないときに実際に減ったHPより大きくても、そのまま使う。
- 残量は初めて読んだときに必要量×開始時の割合で始まる。戦闘開始時に登録する処理は無い（`AbilityUseManager` と同じ）。

## やらないこと
- 味方ステータス欄など、アビリティ一覧以外へのゲージ表示（表示する場所を増やすなら、ViewModelに残量の購読口が要る）
- 一覧を開いている間のゲージの変化・溜まったときの演出（今は一覧が出た時点の値だけ）
- 回復・バフ・与ダメージでのチャージ
- キャラごとに違う溜まり方（今は共通の設定1つ。分けるなら設定をキャラのアセットへ移す）
- 敵のEX（仕組みは敵にも効くが、敵のアセットは `ChargeRequired` が0のまま）
- 戦闘をまたいだ持ち越し

## テストで保証されている挙動
- `Tests/Battle/Models/System/ExCharge/ExChargeManager_Test.cs` — 開始時の残量・行動での加算・EX使用での0リセット・満タンで止まる・すり替わるEXは元のアビリティで数える
- `Tests/Battle/Models/System/ExCharge/ExChargeManager_DamageCharge_Test.cs` — 被ダメージの量（技ごとの合計・下限・上限・切り捨て）、対象ごとの計算、回復では溜まらない、トラップでも溜まる
- `Tests/Battle/Models/System/ExCharge/ExChargeManager_Settings_Test.cs` — 数値を設定アセットから読む
- `Tests/MasterSO/Ability/AbilityDataAsset_ExCharge_Test.cs` — 溜まるまで使えない（使用条件のバフ・派生・憑依斬との組み合わせを含む）
- `Tests/Battle/Models/System/Contracts/AbilityContext_ExCharge_Test.cs` — 使用者の残量を渡す窓口
- `Tests/Battle/Models/System/Menu/BattleMenuManager_ExCharge_Test.cs` — 一覧の要素のチャージの割合と、溜まっていないEXを確定できないこと
- `Tests/Battle/Models/System/Rules/BattleLoop_ExCharge_Test.cs` — 手番で技を使った直後の増減（味方・敵）
- 表示（円形ゲージ）はView層のためテストが無い。実機で確認した
