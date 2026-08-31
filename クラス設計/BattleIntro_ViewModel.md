---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattleIntro_ViewModel.cs
---

# BattleIntro_ViewModel

## 概要
- FieldCharacter_ParentViewが配置すべき味方/敵の人数(AllyCount/EnemyCount)を、コンストラクタでBattleMemberManager.Charactersから集計して公開する薄いViewModel。
- 戦闘開始演出の完了状態(IsIntroFinished)と完了通知(NotifyIntroFinished)は、自身では状態を持たず[BattleIntroState](BattleIntroState.md)へそのまま中継するだけの窓口になっている。

## 各メソッドの解説

### BattleIntro_ViewModel(コンストラクタ)
- publicなコンストラクタ。battleMemberManager.CharactersをTeamで絞り込んでCount集計し、AllyCount/EnemyCountを確定させる。
- VContainerによるDI解決時に、BattleIntro_ViewModelがコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleMemberManager: 戦闘中1つだけ存在するBattleMemberManager(全キャラクターのCharacterStatus一覧を保持するマネージャー)がDIされる
  - introState: 戦闘開始演出の完了状態を保持する[BattleIntroState](BattleIntroState.md)がDIされ、フィールドにそのまま保持される

### NotifyIntroFinished
- publicなメソッド。`_introState.NotifyFinished()`をそのまま呼び出すだけの中継。
- FieldCharacter_ParentView.Constructの最後、味方/敵の仮オブジェクトの配置が完了した直後に呼ばれる。
- 引数
  - (なし)
