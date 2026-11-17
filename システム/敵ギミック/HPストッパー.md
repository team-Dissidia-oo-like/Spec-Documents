# HPストッパー

## 関連ページ
- [敵ギミック（土台）](README.md) — ギミック共通の仕組みと、2つ目を追加するときの引き上げ候補
- [設計判断: HPストッパー](../../設計判断/敵ギミック/HPストッパー.md) — このギミック固有の判断（7件・うち不可逆1件）
- [ゲームデータ: トライオン](../../ゲームデータ/敵/Tamasai2026/Normal/トライオン.md)・[モリコー](../../ゲームデータ/敵/Tamasai2026/Normal/モリコー.md) — どの敵が何段・どの条件で持つか
- [システム: アビリティ実行](../アビリティ実行.md) — 解除判定の起点になるモーション要求を出す側
- [システム: ターン進行](../ターン進行.md) — 通知演出の間ターン進行を止める
- コード: `Battle/Models/System/Gimmick/HpStopper*.cs`, `MasterSO/Gimmick/`

## 概要
敵のHPが一定値で止まり、決められた条件を満たすまで倒せなくなるギミック。
[ticket-175](https://app.notion.com/p/3dd5414bc8b781579518fb17ca5e502c)で実装。敵ギミックの1つ目。

## ゲームとしての仕様
- 敵のHPは `StopHp` で止まり、それ以上減らない。
- 止まった瞬間にメッセージが出る（4.5秒、この間ターン進行は止まる）。
- 特定の属性／攻撃タイプで攻撃すると解除され、またメッセージが出る。
- **解除の契機になった攻撃自体のダメージは通らない。** 通るのは次の攻撃から。
- 1体の敵は複数段持てる。設定順に1段ずつ有効になる。
- 一度解除された段は二度と復活しない。
- 敵のHPバー上に、各段の `StopHp` 位置を示す区切り線が出る。解除された段の線は消える。
- ダメージ表示の数値はクランプされないので、**発動中は表示値とHPバーの減り方が一致しない**（意図した仕様）。
- 解除条件は2種類: 一致判定（指定した属性なら解除）と除外判定（指定した属性以外なら解除）。
- **解除が確定すると、生存している味方全員が全回復する。** どの段の解除でも毎回。同時に何体解除されても1回だけ。発動だけでは回復しない。
  - 回復は一律999として出す。HP満タンの味方にも「999」のポップアップが出る（→ [D-275](../../設計判断/敵ギミック/HPストッパー.md)）。戦闘不能の味方は蘇生しない。
  - 解除通知と同時に、各味方の位置に回復エフェクトを出す。技名表示は出さない。通知と回復の両方が終わってからターンが進む。

## 全体の流れ
```mermaid
sequenceDiagram
    participant Exec as アビリティ実行
    participant Mgr as HpStopperManager
    participant Status as CharacterStatus
    participant BLoop as BattleLoop
    participant NView as 通知演出

    Exec->>Mgr: モーション要求（属性・攻撃タイプ）
    Mgr->>Mgr: 発動済みの段だけ解除条件を評価し、満たせば「予約」
    Exec->>Status: ダメージ反映
    Status->>Status: HP下限でクランプ。初回なら発動
    BLoop->>Mgr: モーション完了後、発動通知の回収と解除の確定
    Mgr-->>BLoop: 表示すべきメッセージ一覧
    BLoop->>NView: 合計ダメージポップアップが消えてから1件ずつ表示
    BLoop->>Exec: 解除があれば、同時に全回復の要求（味方全員に999）
    Exec-->>BLoop: 全回復の演出終了
    NView-->>BLoop: 全件終了
    BLoop->>BLoop: ターン終了処理へ
```

## 登場クラス
| クラス | 層 | 何をするか |
|---|---|---|
| `HpStopperSetting` | MasterSO | 1段ぶんの設定（下限HP・解除条件・2種のメッセージ）。`EnemyDataAsset.HpStoppers` の要素 |
| `HpStopperReleaseCondition` | MasterSO（抽象） | 解除条件の基底。`ShouldRelease(owner, attack)` のみ公開 |
| `AttackAttributeReleaseCondition` | MasterSO | 一致判定。属性・攻撃タイプを各々bool付きで持ちAND可 |
| `AttributeExclusionReleaseCondition` | MasterSO | 除外判定。リストが空なら常に解除しない |
| `HpStopperAttackInfo` | Model | 解除条件へ渡す `readonly struct`。属性と攻撃タイプだけ |
| `HpStopper` | Model | 1段ぶんのランタイム状態。発動と解除（予約→確定）の2系統を持つ |
| `HpStopperManager` | Model | 解除条件の評価・予約・確定・メッセージ収集。解除時の全回復の要求（`CreateFullHealRequest`）も作る |
| `HpStopperReleaseNoticeState` | Model | 通知演出の窓口。メッセージをキューで持ち1件ずつ発火（土台へ引き上げ候補） |
| `HpStopperReleaseNotice_View` | View | 通知メッセージ1枚の表示（土台へ引き上げ候補） |
| `CharacterStatus` | Model | 有効な段を `HpStopper`、残りを `HpStopperQueue` で保持。`ApplyDamage` でクランプ |
| `BattleMemberManager` | Model | `EnemyDataAsset` から段を生成して振り分け（敵のみ） |
| `BattleLoop` | Model | 確定と通知表示の順序制御。解除時は通知と全回復を同時に始め、両方を待つ |
| `FieldCharacter_ParentView` | View | 通知プレハブの生成・表示秒数・メッセージ間隔。全回復はトラップと同じ経路で各味方の位置に演出を出す（技名が空なら技名表示を出さない） |
| `BattleLifetimeScope` | DI | 全回復の演出プレハブ（`FX_HpStopper_FullHeal`）を `HpStopperManager` へ渡す。未設定なら演出なしで回復だけ行う |
| `EnemyStatus_ChildView` | View | HPバー上の区切り線の生成・破棄 |

## 気をつける点
ギミック共通のものは[土台](README.md)の「共通の気をつける点」へ。ここはHPストッパー固有のもの。

- 区切り線の更新は `CurrentHp` の変動では検知できない（HPが動かないまま解除が確定することがある）。通知イベントを購読している。
- 発動していない段の解除条件は評価されない。これは意図したガード（→ [D-005](../../設計判断/敵ギミック/HPストッパー.md)）。
- **回復のヒット（[ticket-317](https://app.notion.com/p/4015414bc8b781da9385fbb072429fbf)）の対象は、解除条件の評価に入らない。** 攻撃を受けていないため。HPストッパーの下限は減る側にしか使わないので、発動中の対象も回復する（→ [アビリティ実行 D-235](../../設計判断/アビリティ実行.md)）。
- **解除の「予約」中は `GetHpFloor()` がまだ `StopHp` を返す。** ここで0を返すと「契機になった攻撃は止める」仕様が崩れる（→ [D-003](../../設計判断/敵ギミック/HPストッパー.md)）。
- **最大HPが999を超える味方は、解除時に全回復しない。** 回復量が一律999のため。プレイヤーキャラのHPが999以下であることはテストで検査している（→ [D-275](../../設計判断/敵ギミック/HPストッパー.md)）。

## やらないこと
- 被弾回数・累計ダメージによる解除（`HpStopper` 側にカウンタが必要）
- バフ・デバフによる解除（`StatusEffectManager` は参照しない）
- ターン経過による解除（被弾を伴わない解除は扱えない）
- 1段の中でのAND/OR（1段につき解除条件アセットは1つ。論理は派生クラス内に書く）
- 解除済みストッパーの再発動
- ダメージ表示へのクランプ反映
- 解除時の全回復での蘇生・敵の回復

## テストで保証されている挙動
`HpStopper` の発動／予約／確定の遷移、`HpStopperManager.CollectActivationMessages`、`CharacterStatus.ApplyDamage` とのHpStopper連携、`BattleLoop` の発動通知（[ticket-177](https://app.notion.com/p/3dd5414bc8b781579518fb17ca5e502c)）。
解除時の全回復: 要求の中身と再生後のHP（満タン・戦闘不能・敵）、`BattleLoop` で解除時のみ1回だけ再生し通知と両方を待つこと、全 `PlayerDataAsset` のHPが999以下であること（[ticket-400](https://app.notion.com/p/4145414bc8b78154a8cbf15fcb7b5df6)）。
