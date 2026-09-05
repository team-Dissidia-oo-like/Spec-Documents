---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/FieldCharacter_ParentView.cs
---

# FieldCharacter_ParentView

## 概要
- 戦闘開始時、味方/敵の仮オブジェクトをInspectorで設定した座標(`_allySlotPositions`/`_enemySlotPositions`)にInstantiateするだけの簡易MonoBehaviour。出現演出そのもの(アニメーション)は未実装で、配置が終わり次第即座に完了を通知する。
- 生成した敵オブジェクトのTransformは`EnemyTransforms`として公開し、EnemyStatus_ParentViewが頭上UIの追従先として参照する。また、CharacterStatusから対応する配置済みTransformを解決する`TryGetTransform`を公開し、DamagePopup_ParentViewがダメージポップアップの表示位置解決に、[BattleMenu_ParentView](BattleMenu_ParentView.md)がターゲットカーソルの追従先解決に使う(いずれも味方・敵いずれのCharacterStatusでも解決できる。No.130でBattleMenu_ParentViewからの利用を追加)。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`_allySlotPositions`/`_enemySlotPositions`の件数がviewModel.AllyCount/EnemyCountに対して不足していればエラーログを出して打ち切る。十分な件数があれば、味方分・敵分それぞれCreateNodeで仮オブジェクトを生成し(味方は`_allyTransforms`に、敵は`_enemyTransforms`に追加)、最後にviewModel.NotifyIntroFinished()を呼ぶ。
- VContainerがこのMonoBehaviourをシーン上で解決する際、DIコンテナ構築時に1回だけ自動的に呼び出す。
- 引数
  - viewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(配置すべき味方/敵の人数AllyCount/EnemyCount、完了通知メソッドNotifyIntroFinishedを持つ)がDIされる

### CreateNode
- private。prefabを`_nodeRoot`配下にInstantiateし、そのtransform.localPositionにpositionを設定して、生成したtransformを返す。
- Construct内の2つのforループから、味方は`_allyNodePrefab`と`_allySlotPositions[i]`で、敵は`_enemyNodePrefab`と`_enemySlotPositions[i]`でそれぞれ繰り返し呼ばれる。
- 引数
  - prefab: 生成する仮オブジェクトのプレハブ(`_allyNodePrefab`または`_enemyNodePrefab`)
  - position: Inspectorで設定されたそのインデックスに対応するローカル座標(`_allySlotPositions[i]`または`_enemySlotPositions[i]`)

### TryGetTransform
- public。引数のcharacter.Teamに応じて`_enemyTransforms`/`_allyTransforms`のどちらを見るかを決め、character.PartyIndexに対応する要素があればtransformへ出力してtrueを返す。範囲外ならfalseを返す(`FieldCharacter_ParentView.cs:96-107`)。
- OnMotionRequested(行為者のTransform解決)、DamagePopup_ParentView.SpawnPopup(被弾したキャラクターのTransform解決)、[BattleMenu_ParentView](BattleMenu_ParentView.md).UpdateEnemyTargetCursor(選択中の敵ターゲットのTransform解決、No.130で追加)から呼ばれる。
- 引数
  - character: Transformを解決したいCharacterStatus(味方・敵いずれも可)

## 未実装として残っている部分
実際の入場アニメーション自体(出現演出のアニメーション化)は未実装。配置座標への`Instantiate`が終わった時点を「演出完了」とみなす簡易実装になっている。詳細は[戦闘開始演出(完了通知基盤)](../機能/戦闘開始演出(完了通知基盤).md)参照。
