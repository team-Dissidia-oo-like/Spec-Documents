# 味方情報表示(AllyStatus)

## 概要
自軍3枠のアイコン・HPバー(現在/最大の実数表示)・パーティスロットアイコンを表示するUI機能。チケット[No.102](https://app.notion.com/p/3c65414bc8b781eb8e0df139affdf9e1)で実装。敵情報表示(EnemyStatus)と対称的な構成だが、味方は編成後に位置が変わらないため頭上追従ではなく固定座標(`_slotPositions`)に配置される点、HPは実数表示である点、HP0時にアイコンをグレーアウトする点が異なる。

```mermaid
sequenceDiagram
    participant Scope as BattleLifetimeScope
    participant VM as AllyStatus_ViewModel
    participant PV as AllyStatus_ParentView
    participant CV as AllyStatus_ChildView
    participant IntroVM as BattleIntro_ViewModel
    participant Status as CharacterStatus

    Scope->>VM: 生成(BattleMemberManager.CharactersからPlayer抽出)
    Scope->>PV: Construct(VM, IntroVM)
    PV->>CV: Instantiate + Setup(ally, _slotPositions[i])
    PV->>IntroVM: IsIntroFinished 購読
    PV->>PV: CanvasGroup.alpha = 0 のまま非表示
    IntroVM-->>PV: IsIntroFinished = true(戦闘開始演出完了)
    PV->>PV: CanvasGroup.alpha = 1 で表示開始
    Status-->>CV: CurrentHp 変化を通知
    CV->>CV: HPバー/テキスト更新、HP<=0ならアイコンをグレーに
```

## クラス図
```mermaid
classDiagram
    class AllyStatus_ViewModel {
        +IReadOnlyList~CharacterStatus~ Allies
    }
    class AllyStatus_ParentView {
        -List~Vector2~ _slotPositions
        +Construct()
    }
    class AllyStatus_ChildView {
        +Setup()
    }
    class BattleMemberManager
    class BattleIntro_ViewModel
    class CharacterStatus

    AllyStatus_ViewModel --> BattleMemberManager : Charactersを抽出
    AllyStatus_ParentView --> AllyStatus_ViewModel : Construct注入
    AllyStatus_ParentView --> BattleIntro_ViewModel : IsIntroFinished購読
    AllyStatus_ParentView --> AllyStatus_ChildView : 生成
    AllyStatus_ChildView --> CharacterStatus : CurrentHp購読
```

## 主要クラス
- [`AllyStatus_ViewModel`](../クラス設計/AllyStatus_ViewModel.md): `BattleMemberManager.Characters`から`Team==Player`を`PartyIndex`順に抽出するだけの薄いViewModel。パーティ構成はバトル中不変なためReactiveにしていない(`AllyStatus_ViewModel.cs:7-19`)。
- [`AllyStatus_ParentView`](../クラス設計/AllyStatus_ParentView.md): `_slotPositions`(Inspectorで設定する固定座標リスト)へ、`Allies`をインデックス対応で初期化時に1回だけ配置する(`AllyStatus_ParentView.cs:15-31`)。座標件数不足は`Debug.LogError`で警告し以降を中断する。
- [`AllyStatus_ChildView`](../クラス設計/AllyStatus_ChildView.md): アイコン・HPスライダー・HPテキスト("現在/最大")・パーティスロットアイコンを持つ。`CurrentHp<=0`でアイコン色をグレー(`Color32(100,100,100,255)`)に変更する(`AllyStatus_ChildView.cs:19-20, 33-38`)。

## 敵情報表示との違い
- 配置方式: 敵は3Dオブジェクトへの頭上追従、味方は固定`_slotPositions`(`AllyStatus_ParentView.cs:12, 42-48`)。
- HP表示: 味方は実数(現在/最大)、敵は%のみ(敵情報表示ページ参照)。
- 生死表現: 味方はHP0でアイコンをグレーアウトするが、敵情報表示側に同等の表現はない。

## 戦闘開始演出との連携
EnemyStatus_ParentViewと同様、[戦闘開始演出(完了通知基盤)](戦闘開始演出(完了通知基盤).md)の`BattleIntro_ViewModel.IsIntroFinished`を購読しCanvasGroupで非表示→表示を切り替える。ただし味方は座標が固定のため、演出完了後に行うのは表示切り替えのみで、EnemyStatus_ParentViewのような追従先の再設定は不要(`AllyStatus_ParentView.cs:30, 34-40`)。

## 未実装として残っている部分
パーティスロットアイコンは3種決め打ち(`_player1/2/3Icon`)で、4人以上編成には対応していない(`ResolvePartySlotIcon`、`AllyStatus_ChildView.cs:40-45`)。
