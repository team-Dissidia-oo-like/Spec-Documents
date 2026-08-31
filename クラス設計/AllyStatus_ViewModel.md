---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/AllyStatus_ViewModel.cs
---

# AllyStatus_ViewModel

## 概要
- BattleMemberManager.Charactersから、Team==Playerの味方だけを抽出しPartyIndex順に並べ替えた一覧をコンストラクタで1回だけ組み立てる薄いViewModel。
- パーティ構成はバトル中に変化しない前提のため、Turn_ViewModelのようなReactivePropertyでの再購読は行わず、単なるIReadOnlyList\<CharacterStatus\>としてViewへ公開する。個々のHP変動自体はView側がCharacterStatus.CurrentHpを直接購読して反映する想定で、このクラスは関与しない。

## 各メソッドの解説

### AllyStatus_ViewModel(コンストラクタ)
- publicなコンストラクタ。battleMemberManager.Charactersのうち`Team == CharacterTeam.Player`の要素だけを`PartyIndex`昇順に並べ替え、`Allies`プロパティに格納する。
- VContainerによるDI解決時に、AllyStatus_ViewModelがコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleMemberManager: 戦闘中1つだけ存在するBattleMemberManager(全キャラクターのCharacterStatus一覧を保持するマネージャー)がDIされる
