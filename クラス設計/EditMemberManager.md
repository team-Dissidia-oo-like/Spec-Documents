---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/EditMemberManager.cs
---

# EditMemberManager

## 概要
- Edit画面で編成中のプレイヤー/エネミーメンバーを保持するクラス。`PlayerMembers`/`EnemyMembers`という「スロット位置とキャラクターの対応」を`ReadOnlyReactiveProperty`として公開する。
- [EditMenuManager](EditMenuManager.md)から一方的に観測される側であり、逆にこのクラスから[EditMenuManager](EditMenuManager.md)を購読することはしない。HomeElementsの所有者は[EditMenuManager](EditMenuManager.md)であり、逆方向の購読は循環依存になるためというコメントが両クラスに残っている(`EditMemberManager.cs:33-34`、[EditMenuManager](EditMenuManager.md)側`EditMenuManager.cs:24-25`)。そのため更新は[EditMenuManager](EditMenuManager.md)から`RecalculateMembers`を能動的に呼ぶプル型ではなくプッシュ型で行われる。

## 主なフィールド
- `_playerMembers`(`ReactiveProperty<List<PlayerDataPositionPair>>`, 公開名`PlayerMembers`) — スロット位置ごとのプレイヤー割り当て。
- `_enemyMembers`(`ReactiveProperty<List<EnemyDataPositionPair>>`, 公開名`EnemyMembers`) — スロット位置ごとのエネミー割り当て。
- `_playerDatabase`(`ReactiveProperty<List<PlayerDataAsset>>`, 公開名`PlayerDatabase`) — CharacterDatabaseのロード完了後にコピーされる、選択可能な全プレイヤーのリスト。
- `_enemyDatabase`(`ReactiveProperty<List<EnemyDataAsset>>`, 公開名`EnemyDatabase`) — `SetEnemiesAsync`でミッション/難易度に応じてロードされるエネミーのリスト。
- `PlayerDataPositionPair`/`EnemyDataPositionPair`(いずれもこのファイル内で定義される`struct`) — キャラクターデータとスロット位置(`_position`)のペア。

## 各メソッドの解説

### コンストラクタ
- `characterDatabase.IsLoadedPlayers`を購読し、ロード完了時に`characterDatabase.PlayerDataAssets`を`_playerDatabase`へコピーする。

### SetEnemiesAsync
- `CharacterDatabase.LoadMissionEnemyDataAssetsAsync(key)`を await し、結果を`_enemyDatabase`へセットする非同期メソッド。[EditMenuManager](EditMenuManager.md)の`OnDifficultySelectConfirmed`(難易度確定時)から`_editMemberManager.SetEnemiesAsync(_characterDatabase, EnemyDatabaseKey()).Forget()`という形でfire-and-forgetで呼ばれる。

### RecalculateMembers
```csharp
// EditMenuManagerがHomeElementsの変化を検知するたびに呼び出す。
// HomeElementsの持ち主はEditMenuManagerであり、EditMemberManagerが逆に購読すると循環依存になるため能動的な通知の形を取っている。
public void RecalculateMembers(List<HomeElement> homeElements)
```
`SetPlayerMembers`/`SetEnemyMembers`を順に呼び、`homeElements`の中から`EditMenuElementType.CharacterFrame`/`EnemyFrame`の要素だけを抽出して`PlayerMembers`/`EnemyMembers`を再構築する。[EditMenuManager](EditMenuManager.md)が保持する`HomeElement`(`_playerDataAsset`/`_enemyDataAsset`と`_instanceIndex`を持つ)を、このクラス独自の軽量な`PlayerDataPositionPair`/`EnemyDataPositionPair`へ変換して持ち直す形になっている。

## 協働クラス
- [EditMenuManager](EditMenuManager.md): `PlayerDatabase`/`PlayerMembers`/`EnemyMembers`の購読元であり、`RecalculateMembers`/`SetEnemiesAsync`の呼び出し元。
- CharacterDatabase: プレイヤー/エネミーのマスタデータ提供元(このクラスの外にある通常クラス)。
