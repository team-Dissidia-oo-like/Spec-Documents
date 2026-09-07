---
tags: [Battle, ViewModel]
defined_file: Assets/Project/Scripts/Battle/ViewModels/BattleMenu_ViewModel.cs
---

# BattleMenu_ViewModel

## 概要
[BattleMenuManager](BattleMenuManager.md)が持つアビリティ・ターゲット選択肢一覧、および[BattleCursorSystem](BattleCursorSystem.md)が持つカーソル状態を、コンストラクタで`ReadOnlyReactiveProperty`に変換してそのままViewへ中継する薄いViewModel。

味方ターゲット選択(SingleAlly)に対応するViewは今回未実装のため、`AllyTargetSelectElements`/`AllyTargetCursorIndex`/`IsSelectingAlly`は公開していない。ターゲットカーソルの表示・移動は、アビリティ選択画面が表示されている間(`AbilitySelectElements`が空でない間)は`IsSelectingAlly`(State A/Bのどちらか)を問わず有効なままにする方針のため、`IsSelectingAlly`をView側で参照する必要が無い。

## フィールド/プロパティ
- `_battleMenuManager : BattleMenuManager` — `LastConfirmedAbility`/`NotifyAbilityMenuHidden`の中継先として保持。
- `AbilitySelectElements : ReadOnlyReactiveProperty<List<AbilitySelectElement>>` — [BattleMenuManager](BattleMenuManager.md).`AbilitySelectElements`をそのまま変換したもの。
- `EnemyTargetSelectElements : ReadOnlyReactiveProperty<List<TargetSelectElement>>` — [BattleMenuManager](BattleMenuManager.md).`EnemyTargetSelectElements`をそのまま変換したもの(No.130で追加)。
- `AbilityCursorIndex : ReadOnlyReactiveProperty<int>` — [BattleCursorSystem](BattleCursorSystem.md)の同名プロパティをそのまま変換したもの(No.131で`Focus`の中継は廃止した)。
- `EnemyTargetCursorIndex : ReadOnlyReactiveProperty<int>` — [BattleCursorSystem](BattleCursorSystem.md).`EnemyTargetCursorIndex`をそのまま変換したもの(No.130で追加)。
- `LastConfirmedAbility : AbilityDataAsset`(読み取り専用) — `_battleMenuManager.LastConfirmedAbility`をそのまま返すプロパティ。非表示演出で「選択されたアビリティ」を判定するために使う。

## 各メソッドの解説

### コンストラクタ
- publicなコンストラクタ。`battleMenuManager.AbilitySelectElements`/`EnemyTargetSelectElements`、`battleCursorSystem.AbilityCursorIndex`/`EnemyTargetCursorIndex`をそれぞれ`ToReadOnlyReactiveProperty()`で変換し、同名プロパティに格納する(No.131以前は`battleCursorSystem.Focus`も同様に変換していたが、Focus自体の廃止に伴い削除した)。
- VContainerによるDI解決時に、`BattleMenu_ViewModel`がコンストラクタインジェクションされるタイミングで1回だけ呼ばれる。
- 引数
  - battleMenuManager: 戦闘中1つだけ存在する[BattleMenuManager](BattleMenuManager.md)(アビリティ選択肢や確定済みアビリティを管理するマネージャー)がDIされ、フィールドにも保持される。
  - battleCursorSystem: 戦闘中1つだけ存在する[BattleCursorSystem](BattleCursorSystem.md)(メニューのフォーカス位置・カーソルインデックスを管理するシステム)がDIされる。

### NotifyAbilityMenuHidden
- publicなメソッド。`_battleMenuManager.NotifyAbilityMenuHidden(isHidden)`をそのまま呼び出すだけの中継。
- [BattleMenu_ParentView](BattleMenu_ParentView.md).`HideAbilityElements`から、選択されなかったアビリティの退場演出が確定した直後(`isHidden: false`)、および選択されたアビリティの退場演出が完了した直後(`isHidden: true`)に呼ばれる。
- 引数
  - isHidden: アビリティ一覧の非表示演出が完全に終わったかどうか。演出開始確定時は`false`、退場アニメーション完了時は`true`。

## 協働クラス
- [BattleMenuManager](BattleMenuManager.md) — `AbilitySelectElements`/`EnemyTargetSelectElements`/`IsSelectingAlly`/`LastConfirmedAbility`/`NotifyAbilityMenuHidden`の中継元。
- [BattleCursorSystem](BattleCursorSystem.md) — `AbilityCursorIndex`/`EnemyTargetCursorIndex`の中継元。
- [BattleMenu_ParentView](BattleMenu_ParentView.md) — このViewModelを購読・呼び出す唯一のView。
