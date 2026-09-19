---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Timeline/Member/BattleMemberManager.cs
---

# BattleMemberManager

## 概要
- Battle画面における「戦闘参加キャラクター一覧」の唯一の構築元。コンストラクタで[BattleSetupData](BattleSetupData.md)を受け取り、その場で全キャラクターの[CharacterStatus](CharacterStatus.md)を組み立てて保持する、実質イミュータブルなコンテナ(`BattleMemberManager.cs:3-40`)。
- 現状、コンストラクタ実行後にキャラクターリストを再構築する経路は無い。[TurnManager](TurnManager.md)・[BattleLoop](BattleLoop.md)など戦闘中の各Model層は、DIで注入されたこのクラスの`Characters`を通じて同一の[CharacterStatus](CharacterStatus.md)インスタンス群を共有する。

## フィールド/プロパティ
- `_battleSetupData : BattleSetupData` — コンストラクタで受け取った編成データへの参照(`Characters`の再構築には使っていない)。
- `_characters : List<CharacterStatus>` — `BuildCharacters`で構築したキャラクター一覧の実体。
- `Characters : IReadOnlyList<CharacterStatus>` — `_characters`の読み取り専用公開プロパティ。DIで注入された他クラスはここから全キャラクターを参照する。

## メソッド
### BuildCharacters(battleSetupData) (static)
- [BattleSetupData](BattleSetupData.md)の`Players`/`Enemies`(いずれも`XxxDataPositionPair`のリスト)を1件ずつ[CharacterStatus](CharacterStatus.md)に変換する(`BattleMemberManager.cs:15-39`)。
- プレイヤー側は`CharacterTeam.Player`、エネミー側は`CharacterTeam.Enemy`を渡してコンストラクタを呼び、`Id`/`Name`/`Icon`/`Speed`/`Attack`/`Defense`/`HP`をマスターデータ(`_playerData`/`_enemyData`)からそのままコピーする。
- コンストラクタ引数に含まれない残りのプロパティ(`AttributeResistance`・`AttackTypeResistance`・`Abilities`・`PartyIndex`)はオブジェクト初期化子で設定する。`PartyIndex`には`XxxDataPositionPair`側の配置スロット(`_position`)を渡しており、これが[CharacterStatus](CharacterStatus.md)側で「Edit画面での配置スロット」として説明されている値の入力元にあたる。
- エネミー側に限り、[EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`(リスト)から`CreateHpStopperStages`で組み立てた段のQueueを、先頭を`HpStopper`プロパティへ、残りを`HpStopperQueue`プロパティへそれぞれ代入する。プレイヤー側では生成せず、HPストッパーは敵専用のギミックになっている([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

### CreateHpStopperStages(settings) (static)
- [HpStopperSetting](HpStopperSetting.md)のリストから、`ReleaseCondition`が未設定(null)の要素を除いた各段を[HpStopper](HpStopper.md)へ変換し、設定順(=段階の発動順)のまま`Queue<HpStopper>`へ積んで返す。
- 「その段は無し」の判定に`ReleaseCondition`のnullを使う理由は[HpStopperSetting](HpStopperSetting.md)側に記載。要素が1つも該当しなければ空のQueueが返り、呼び出し元(`BuildCharacters`)はこれを「ストッパー無し」として扱う(`HpStopper`はnull、`HpStopperQueue`は空のまま)。
- 引数
  - `settings : List<HpStopperSetting>`: [EnemyDataAsset](EnemyDataAsset.md).`HpStoppers`から読み取ったHPストッパー設定のリスト。

## 協働クラス
- [BattleSetupData](BattleSetupData.md): 構築元データ。コンストラクタで受け取る。
- [CharacterStatus](CharacterStatus.md): このクラスが構築・保持する対象。
- [TurnManager](TurnManager.md) / [BattleLoop](BattleLoop.md): `Characters`を注入されて参照する主な利用側。
- [EnemyDataAsset](EnemyDataAsset.md) / [HpStopperSetting](HpStopperSetting.md): HPストッパー設定の読み取り元。
- [HpStopper](HpStopper.md): 敵の[CharacterStatus](CharacterStatus.md)へ代入するために生成するランタイム表現。
- [HpStopperManager](HpStopperManager.md): `Characters`を注入され、`HpStopper`の解除条件を評価する側。
