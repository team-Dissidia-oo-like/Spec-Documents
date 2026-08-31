---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/AllyStatus_ChildView.cs
---

# AllyStatus_ChildView

## 概要
- 味方情報パネルの1要素として、CharacterStatusからアイコン・パーティスロット画像・HPバー(スライダー+数値テキスト)を初期化し、以後はCurrentHpの変動に自動追従して表示を更新する。
- パーティスロットアイコンは、キャラクター本来のアイコン(CharacterStatus.Icon)ではなく、PartyIndex(パーティ内の並び順)に応じて用意した3種のSpriteから出し分ける。
- [AllyStatus_ParentView](AllyStatus_ParentView.md)が戦闘開始時に1回だけ生成・Setupする末端の描画担当で、以降はCharacterStatus.CurrentHpのReactivePropertyを自ら購読して自律的に更新し続ける。

## 各メソッドの解説

### Setup
- CharacterStatusを受け取り、アイコン・パーティスロット画像・HPスライダーの最大値(character.MaxHp)を初期化し、CurrentHpの変化購読(AddTo(this)でこのコンポーネント破棄時に自動解除)を開始する。
- AllyStatus_ParentViewのCreateNodeから、戦闘開始時に味方キャラクター1体につき1回だけ呼ばれる。
- 引数
  - character: 表示対象の味方キャラクターのCharacterStatus(AllyStatus_ViewModel.Alliesの1件)

### UpdateHp
- 現在HPに応じてスライダー値・数値テキスト("現在HP/最大HP")・アイコン色(生存時は白、HP0以下でグレーアウト)を更新する。
- Setupで登録したcharacter.CurrentHp.Subscribeのコールバックとして、CurrentHpが変化するたび呼ばれる。
- 引数
  - currentHp: 変化後の現在HP値
  - maxHp: Setup時に確定したそのキャラクターの最大HP(character.MaxHp)

### ResolvePartySlotIcon
- PartyIndex(0始まり)を、あらかじめ用意した3種のパーティスロットSpriteのいずれかに変換するprivateなヘルパー。
- Setup内で、パーティスロットアイコンを設定する際に1回呼ばれる。
- 引数
  - partyIndex: character.PartyIndex(パーティ内の並び順)

## 未実装として残っている部分
パーティスロットアイコンは3種決め打ち(`_player1/2/3Icon`)で、4人以上編成には対応していない(ResolvePartySlotIcon)。
