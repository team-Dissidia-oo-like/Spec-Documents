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

## 協働クラス
- [BattleSetupData](BattleSetupData.md): 構築元データ。コンストラクタで受け取る。
- [CharacterStatus](CharacterStatus.md): このクラスが構築・保持する対象。
- [TurnManager](TurnManager.md) / [BattleLoop](BattleLoop.md): `Characters`を注入されて参照する主な利用側。
