---
tags: [Battle, MasterSO, 基底クラス]
defined_file: Assets/Project/Scripts/MasterSO/Character/CharacterDataAsset.cs
---

# CharacterDataAsset

## 概要
プレイヤー・敵に共通する基礎ステータス(Id/Name/HP/Attack/Defense/Speed/属性耐性/攻撃属性耐性/Icon)を保持する、`PlayerDataAsset`/`EnemyDataAsset`の基底ScriptableObject。C#の`abstract`キーワードは付いていないが、`[CreateAssetMenu]`属性を持たず(継承先の`PlayerDataAsset`/`EnemyDataAsset`のみが持つ)、実質的に単体ではアセット化されない基底クラスとして使われる。

自身はランタイムロジックを持たず値を保持するだけのマスターデータであり、耐性値の参照や戦闘用ステータスへのコピーは[BattleMemberManager](BattleMemberManager.md)など別クラスが行う。

属性種別を表す`enum AttributeType`(None/Fire/Water/Thunder/Wind/Earth/Light/Dark)と攻撃属性を表す`enum AttackType`(Melee/Ranged/Magic)、およびそれぞれの耐性値をキャラクターごとに個別設定できる`struct AttributeTypeResistanceEntry`/`AttackTypeResistanceEntry`を同一ファイル内に定義している。

## フィールド/プロパティ
- `Id : string`(`[ReadOnly]`) — `OnValidate`で一度だけGUID採番され、以後変化しない一意識別子。
- `Name : string` / `HP : int` / `Attack : float` / `Defense : float` / `Speed : float` — 基礎ステータス。
- `AttributeResistance : List<AttributeTypeResistanceEntry>` / `AttackTypeResistance : List<AttackTypeResistanceEntry>` — 属性/攻撃タイプごとの耐性値。
- `Icon : Sprite` — キャラクターアイコン。

## 各メソッドの解説

### OnValidate
- `Id`が未設定(空文字)の場合のみ`Guid.NewGuid()`で新規GUIDを生成し、`Id`にセットするprivateなコールバック。
- Unityエディタ上でこのScriptableObjectアセットの値を変更・保存した際にUnityから自動的に呼ばれる。スクリプトから明示的に呼ばれることはない。
- 引数
  - なし

## 用途
- `PlayerDataAsset`/`EnemyDataAsset`(いずれも対応するクラス設計ファイルは未作成)が継承し、`Abilities : List<AbilityDataAsset>`など各キャラクター種別固有のフィールドを追加している。
- [BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が、`AttributeResistance`/`AttackTypeResistance`を含む各フィールドの値を[CharacterStatus](CharacterStatus.md)のコンストラクタ引数へそのままコピーする(`BattleMemberManager.cs:22-33`)。

## 協働クラス
- [CharacterStatus](CharacterStatus.md) — 戦闘中の可変ステータスとして、このアセットの値をコピーして保持する側。
- [BattleMemberManager](BattleMemberManager.md) — このアセットから`CharacterStatus`を構築する側。
- `PlayerDataAsset` / `EnemyDataAsset` — このクラスを継承する具象クラス(対応するクラス設計ファイルは未作成)。
