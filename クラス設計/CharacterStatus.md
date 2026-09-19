---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Member/CharacterStatus.cs
---

# CharacterStatus

## 概要
- 戦闘中の1キャラクター(プレイヤー・エネミー問わず)の状態を保持するModelクラス(`CharacterStatus.cs:7-65`)。CTBターン進行(`NextTurnCount`/`Speed`)だけでなく、HP管理・耐性・使用可能アビリティなど、戦闘システム全体で共有される可変状態を集約している。
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[BattleSetupData](BattleSetupData.md)のマスターデータから1体ずつ構築し、以降は同一インスタンスが[TurnManager](TurnManager.md)・[TurnOrderCalculator](TurnOrderCalculator.md)・[BattleLoop](BattleLoop.md)・[AbilityExecutor](AbilityExecutor.md)など戦闘中の各Model層で共有される。

## フィールド/プロパティ
- `Id : string` / `Name : string` / `Icon : Sprite` / `Team : CharacterTeam` — コンストラクタで設定される不変の識別情報。
- `PartyIndex : int` — Edit画面での配置スロット(0始まり)。ターン順ノードのアイコン出し分けなど、陣営内での並び順を要する表示に使う([BattleMemberManager](BattleMemberManager.md)が`XxxDataPositionPair._position`から設定)。
- `NextTurnCount : float` — CTBゲージ値。[TurnOrderCalculator](TurnOrderCalculator.md)が読み書きする。
- `Speed : float` / `Attack : float` / `Defense : float` — 戦闘計算に使う基礎ステータス(いずれも可変)。
- `MaxHp : int` — コンストラクタでのみ設定される最大HP。
- `_currentHp : ReactiveProperty<int>` / `CurrentHp : ReadOnlyReactiveProperty<int>` — 現在HP。View側がHPバー表示のために購読する読み取り専用プロパティ(`CharacterStatus.cs:35-38`)。
- `IsAlive : bool` — `CurrentHp.CurrentValue > 0`。
- `AttributeResistance : List<AttributeTypeResistanceEntry>` / `AttackTypeResistance : List<AttackTypeResistanceEntry>` — 属性/攻撃タイプ耐性。未設定(空リスト)なら耐性0%として扱う設計(`CharacterStatus.cs:53`のコメント)。
- `Abilities : List<AbilityDataAsset>` — 使用可能アビリティ一覧。未設定(空リスト)なら使用可能アビリティ無しとして扱う。現状敵側はここに何も入らない(`CharacterStatus.cs:57`のコメント)、[BattleLoop](BattleLoop.md).`ExecuteEnemyTurnAsync`はこの前提のもと空チェックを行っている。
- `HpStopper : HpStopper` — 敵ギミック「HPストッパー」の現在アクティブな段のランタイム状態。未設定(null)ならストッパー無しで、その場合の`ApplyDamage`の挙動は従来通り(下限0)になる。[BattleMemberManager](BattleMemberManager.md)が[EnemyDataAsset](EnemyDataAsset.md)の設定から生成して代入し、現状プレイヤー側には代入されない([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。
- `HpStopperQueue : Queue<HpStopper>` — `HpStopper`の後に控える、まだアクティブになっていない残りの段(段階式ストッパー用)。デフォルトは空のQueue。[HpStopperManager](HpStopperManager.md)が`HpStopper`の解除確定のたびにここから1件取り出し、次の`HpStopper`へ差し替える。

## メソッド
### ApplyDamage(amount)
- ダメージ量(正の値)を受け取り、HP下限値を下回らないようクランプして`_currentHp`へ反映する。[AbilityExecutor](AbilityExecutor.md)などダメージ計算側からの呼び出しを想定。
- 下限値は[HpStopper](HpStopper.md).`GetHpFloor()`が返す値(ストッパー未設定・解除済みなら0、発動中なら`StopHp`)。ストッパーを持たないキャラクターでは常に0となり、従来の「0未満にならないようクランプ」と同じ挙動になる。
- 下限値と現在HPの小さい方を実際の下限として使う。`StopHp`より低いHPの状態でストッパーが有効になっている場合(テストで`SetCurrentHp`を使って組んだ状態など)に、ダメージを与えたはずがHPが`StopHp`まで**増える**という逆転を防ぐため。
- HP反映後、`HpStopper`が設定されていて反映後のHPが`StopHp`以下になった場合は[HpStopper](HpStopper.md).`TryActivate()`を呼ぶ(HPが初めて`StopHp`に達した=発動した瞬間の検知)。[HpStopperManager](HpStopperManager.md).`CollectActivationMessages`がターン終了時にこれを拾い、解除メッセージと同じ仕組みで発動メッセージを表示する。

### SetCurrentHp(value)
- HPを直接値で設定する。テストでの初期状態セットアップ用(`CharacterStatus.cs:47-51`のコメント)。`Math.Clamp(value, 0, MaxHp)`で範囲を保証する。
- テスト用のセットアップ経路なのでHPストッパーの影響は受けず、`HpStopper`が発動中でも`StopHp`未満の値を設定できる。

### GetAttributeResistance(type) / GetAttackTypeResistance(type)
- それぞれ`AttributeResistance`/`AttackTypeResistance`から該当`Type`のエントリを`FirstOrDefault`で探し、`Value`を返す(見つからなければデフォルト値=0)。

## 協働クラス
- [BattleMemberManager](BattleMemberManager.md): 構築元。
- [TurnOrderCalculator](TurnOrderCalculator.md): `NextTurnCount`/`Speed`を読み書きするゲージ計算側。`IsAlive`が`false`のキャラクターは行動者選出の候補から除外する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0))。
- [BattleLoop](BattleLoop.md): `Team`/`IsAlive`による勝敗判定、`Abilities`による敵AI行動決定に利用。
- [AbilityDataAsset](AbilityDataAsset.md): `Abilities`の要素型。
- [HpStopper](HpStopper.md): `HpStopper`の型。`ApplyDamage`のクランプ下限を`GetHpFloor()`から得る。
- [HpStopperManager](HpStopperManager.md): 被弾時に`HpStopper`の解除条件を評価して解除予約を立て、モーション完了後に解除を確定させる側。
- [Turn_ParentView](Turn_ParentView.md): `TurnNode.Actor`経由でこのクラスの情報(アイコン等)を表示。
- [TurnNode_ChildView](TurnNode_ChildView.md): `CurrentHp`を購読し、0になった瞬間に`ActorDied`を発火してターン順ストリップから即座に退場する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0))。
