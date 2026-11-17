# アビリティ実行

## 関連ページ
- [設計判断: アビリティ実行](../../設計判断/アビリティ実行.md) — このシステムで何をなぜ決めたか（82件・うち不可逆5件）
- [設計判断: 横断](../../設計判断/横断.md) — 「Viewが完了を通知し、待つ側が待つ」パターンの出どころ
- [システム: ターン進行](../ターン進行.md) — 手番を渡してくる側。合計ダメージの待ち合わせ相手。弱点を突いたら追加ターン
- [システム: 敵AI](../敵AI/README.md) — 敵の手番に使うアビリティと対象を決める側
- [システム: 状態効果](../状態効果/README.md) — 技で付けるバフ・デバフの置き場所。かばう・被ダメージ軽減を引く相手
- [システム: HPストッパー](../敵ギミック/HPストッパー.md) — モーション要求を購読して解除条件を評価する側
- [ゲームデータ](../../ゲームデータ/README.md) — キャラごとの技の中身・数値・見え方
- コード: `Battle/Models/System/Ability/`, `Battle/Models/Abilities/`, `Battle/Views/`

## 概要
手番キャラのアビリティ選択から、ダメージ計算・モーション再生・HP反映・ダメージ表示、技の後の反撃などの後処理までを扱う。
選択とモーションは `AbilityExecutor` を挟んだ1本の流れなので1システムにしてあり、量が多いため話題ごとにページを分けている。

| ページ | 中身 |
|---|---|
| [選択](選択.md) | アビリティ一覧の操作・詳細説明・使用条件・使用回数・パネルの裏返し |
| [ダメージ計算](ダメージ計算.md) | ダメージと回復量の式・軽減・倍率・クリティカル・属性弱点・回復 |
| [攻撃回数と追加効果](攻撃回数と追加効果.md) | ランダムな相手への攻撃・回数の変化・追撃・追加効果・行動負荷 |
| [かばう・反撃](かばう・反撃.md) | かばう・反撃・トラップの誘発と、技の後の処理の順序 |
| [モーションと演出](モーションと演出.md) | 向き合わせと移動・被弾と戦闘不能・技のエフェクト・ダメージ表示 |

## 全体の流れ
```mermaid
sequenceDiagram
    participant Menu as BattleMenuManager
    participant Exec as AbilityExecutor
    participant State as AbilityMotionState
    participant Field as FieldCharacter_ParentView
    participant BLoop as BattleLoop

    Menu->>Exec: Execute(アビリティ, 使用者, 対象)
    Exec->>Exec: すり替わり・かばう・攻撃回数を決め、予約を取り、バフ・デバフを付ける
    Exec->>Exec: ヒットごと・対象ごとのダメージを決める（クリティカル・弱点もここで）
    Exec->>State: RequestMotion
    Exec-->>BLoop: 予約（誘発トラップ・反撃・追撃）
    State-->>Field: モーション再生。ヒットのたびにHP反映・数値表示
    Field->>State: NotifyMotionFinished
    BLoop->>BLoop: 追撃 → 誘発トラップ → 反撃 → HPストッパー → 追加ターン → 手番の終わり
```

## 気をつける点
- **使用可否で弾いているのはメニュー（`BattleMenuManager.Confirm`）と敵AIだけ。** `AbilityExecutor` 自身は使用可否も残り回数も見ないので、実行する経路を足すときはそこでも `IsUsable` を確認すること。
- **`AbilityMotionState` は1度に1つの要求が前提。** 技・トラップ・反撃・回復はどれも1つずつ要求し、終わりを待ってから次を出す。

## やらないこと
- HPが0になったキャラを消す・下げるなどの扱い
- 戦闘不能のキャラの蘇生
