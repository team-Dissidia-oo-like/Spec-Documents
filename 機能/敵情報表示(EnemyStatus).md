# 敵情報表示(EnemyStatus)

## 概要
敵の名前・アルファベットID(A/B/C)・HP割合(%のみ、実数非開示)を表示する頭上パネル機能。チケット[No.101](https://app.notion.com/p/3c65414bc8b781409425e5676b43a05f)で実装。[味方情報表示(AllyStatus)](味方情報表示(AllyStatus).md)と対称的な構成だが、敵は3Dオブジェクト(`FieldCharacter_ParentView`)の頭上に追従表示する点が大きく異なる。追従先の実体Transformは[戦闘開始演出(完了通知基盤)](戦闘開始演出(完了通知基盤).md)の完了後にしか存在しないため、表示開始自体もその完了を待つ。

```mermaid
sequenceDiagram
    participant Scope as BattleLifetimeScope
    participant VM as EnemyStatus_ViewModel
    participant PV as EnemyStatus_ParentView
    participant CV as EnemyStatus_ChildView
    participant Field as FieldCharacter_ParentView
    participant IntroVM as BattleIntro_ViewModel
    participant Status as CharacterStatus

    Scope->>VM: 生成(BattleMemberManager.CharactersからEnemy抽出)
    Scope->>PV: Construct(VM, IntroVM, Field)
    PV->>CV: Instantiate + Setup(enemy)
    PV->>IntroVM: IsIntroFinished 購読
    PV->>PV: CanvasGroup.alpha = 0 のまま非表示
    IntroVM-->>PV: IsIntroFinished = true
    PV->>Field: EnemyTransforms を取得
    PV->>CV: SetTrackingTarget(敵Transform, Camera.main)
    Note over CV: ここからNo.121のスコープ
    CV->>CV: 座標変換(WorldToCanvasUtility.Convert)を実行しanchoredPositionを設定
    PV->>PV: CanvasGroup.alpha = 1 で表示開始
    loop 毎フレーム(LateUpdate)
        CV->>CV: カメラの解像度(pixelWidth/pixelHeight)が前回計算時と同じか比較
        opt 解像度が変化した場合
            CV->>CV: 座標変換を再実行してanchoredPositionを更新
        end
    end
    Note over CV: ここまでNo.121のスコープ
    Status-->>CV: CurrentHp 変化を通知
    CV->>CV: HP割合(%)を再計算し表示更新
```

## クラス図
```mermaid
classDiagram
    class EnemyStatus_ViewModel {
        +IReadOnlyList~CharacterStatus~ Enemies
    }
    class EnemyStatus_ParentView {
        -List~EnemyStatus_ChildView~ _childViews
        +Construct()
    }
    class EnemyStatus_ChildView {
        +Setup()
        +SetTrackingTarget()
    }
    class BattleMemberManager
    class BattleIntro_ViewModel
    class FieldCharacter_ParentView
    class CharacterStatus

    EnemyStatus_ViewModel --> BattleMemberManager : Charactersを抽出
    EnemyStatus_ParentView --> EnemyStatus_ViewModel : Construct注入
    EnemyStatus_ParentView --> BattleIntro_ViewModel : IsIntroFinished購読
    EnemyStatus_ParentView --> FieldCharacter_ParentView : EnemyTransforms参照
    EnemyStatus_ParentView --> EnemyStatus_ChildView : 生成
    EnemyStatus_ChildView --> CharacterStatus : CurrentHp購読
```

## 主要クラス
- [`EnemyStatus_ViewModel`](../クラス設計/EnemyStatus_ViewModel.md): `BattleMemberManager.Characters`から`Team==Enemy`を`PartyIndex`順に抽出するだけの薄いViewModel(`AllyStatus_ViewModel`と対称、`EnemyStatus_ViewModel.cs:5-17`)。
- [`EnemyStatus_ParentView`](../クラス設計/EnemyStatus_ParentView.md): `ViewModel.Enemies`分の`EnemyStatus_ChildView`を初期化時に1回だけ生成するだけで、以降の増減はない(`EnemyStatus_ParentView.cs:20-31`)。
- [`EnemyStatus_ChildView`](../クラス設計/EnemyStatus_ChildView.md): 1体分の名前・IDアイコン・HPスライダー・HP%テキストを持ち、`CharacterStatus.CurrentHp`をSubscribeして更新する(`EnemyStatus_ChildView.cs:29-38`)。

## 頭上追従の仕組み(追従開始タイミングと座標キャッシュ)
戦闘開始時点では敵の3Dオブジェクト(`FieldCharacter_ParentView`が生成)がまだ存在しないため、`EnemyStatus_ParentView`は自身の生成時点では追従先を設定できない。`BattleIntro_ViewModel.IsIntroFinished`を購読し、演出完了を待ってから`FieldCharacter_ParentView.EnemyTransforms`を追従先として各`ChildView`へ設定し、CanvasGroupを表示状態にする(`EnemyStatus_ParentView.cs:20-55`)。

敵オブジェクト・カメラ(`Camera.main`)とも戦闘中にワールド座標が変化しない前提のため、`SetTrackingTarget`呼び出し時に座標変換(ワールド座標→スクリーン座標→Canvasローカル座標)を1回だけ実行し、`_rectTransform.anchoredPosition`へ設定する。ただし座標変換の結果はワールド座標だけでなくカメラの解像度(`pixelWidth`/`pixelHeight`)にも依存するため、`LateUpdate`では解像度が前回計算時から変化していないかを毎フレーム軽量な整数比較で確認し、実際に変化した場合(ウィンドウリサイズ・解像度変更・画面回転など)のみ座標変換を再実行する(`EnemyStatus_ChildView.cs:42-70`、[No.121](https://app.notion.com/p/3ce5414bc8b781699045cef1af11b429))。

## HP表示: 割合のみで実数非開示
敵のHPは実数を見せない仕様のため、`_hpText`は常に`Mathf.RoundToInt(currentHp/maxHp*100)`で丸めた%表記のみ(`EnemyStatus_ChildView.cs:58-62`)。`AllyStatus_ChildView`が実数(現在/最大)を出すのと対照的([味方情報表示](味方情報表示(AllyStatus).md)参照)。

## IDアイコンとパーティスロットの対応
`PartyIndex`(0始まり)をswitchでA/B/Cのアイコンにマッピングする。3体を超える枠は一律Cアイコンにフォールバックする実装になっている(想定枠数は3のため通常到達しない、`EnemyStatus_ChildView.cs:65-70`)。

## 未実装として残っている部分
Edit画面のEnemyInformation(敵詳細画面)とは別物で、こちらはBattle中の簡易表示のみ。敵が3体を超える構成への対応(IDアイコンD以降)は未着手。

## テストで保証されている挙動
`EnemyStatus_ChildView_Test.cs`が、Setup直後のHP即時反映・ApplyDamageによるHP変動反映・端数の丸め(Mathf.RoundToIntの銀行丸め挙動を含む)・PartyIndexからIDアイコンへの変換・View破棄後の購読解除に加え、SetTrackingTargetによる座標変換とLateUpdateでの解像度差分検知(解像度が変化していない場合は再計算しない、幅/高さいずれかまたは両方が変化した場合は再計算する、破棄済みターゲットに対して例外を投げない)を検証している。
