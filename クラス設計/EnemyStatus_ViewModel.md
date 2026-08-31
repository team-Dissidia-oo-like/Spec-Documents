---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/EnemyStatus_ViewModel.cs
---

# EnemyStatus_ViewModel

## 概要
- BattleMemberManager.Charactersから、Team==Enemyの敵だけを抽出しPartyIndex順に並べ替えた一覧をコンストラクタで1回だけ組み立てる薄いViewModel。[AllyStatus_ViewModel](AllyStatus_ViewModel.md)と対称の実装。
- 並べ替えた結果はIReadOnlyList\<CharacterStatus\>としてそのままViewへ公開するだけで、以降の状態変化には関与しない。

## 各メソッドの解説

### EnemyStatus_ViewModel(コンストラクタ)
- publicなコンストラクタ。battleMemberManager.Charactersのうち`Team == CharacterTeam.Enemy`の要素だけを`PartyIndex`昇順に並べ替え、`Enemies`プロパティに格納する。
- VContainerによるDI解決時に、EnemyStatus_ViewModelがコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleMemberManager: 戦闘中1つだけ存在するBattleMemberManager(全キャラクターのCharacterStatus一覧を保持するマネージャー)がDIされる
