# Edit画面の土台

## 関連ページ
- [設計判断: 編成・ミッション選択](../../設計判断/編成・ミッション選択.md) — このシステムで何をなぜ決めたか（22件）
- [設計判断: 横断](../../設計判断/横断.md) — 複数システムにまたがる判断（このシステムに効いている項目は無い。理由は台帳側に記載）
- [システム: ミッション選択](ミッション選択.md) — ミッション一覧・難易度の画面
- [システム: 編成](編成.md) — Home画面・キャラクター一覧・敵の詳細
- [システム: キャラクター詳細](キャラクター詳細.md) — キャラクター一覧から Shift で開く詳細画面
- [システム: アビリティ実行](../Battle/アビリティ実行/README.md) — Battle側の「入力 → カーソル → メニュー」。同じ三層構成だが実装は別系統
- [システム: マスターデータ](../マスターデータ.md) — `MissionDatabase`／`CharacterDatabase`／`EditUiDatabase` を供給する側
- コード: `Edit/`

## 概要
Editシーンの6つの画面（`EditMenuType`。キャラクター詳細を含む）に共通の仕組み。6画面を1つのGameObjectツリーに同居させ、Model層が持つ「今どの画面のどの要素にカーソルがあるか」をView層が描画するだけの形になっている。
画面ごとの中身は[ミッション選択](ミッション選択.md)・[編成](編成.md)・[キャラクター詳細](キャラクター詳細.md)。**シーンを越える仕組みは[シーン遷移・DI](../シーン遷移・DI.md)の担当。**

## ゲームとしての仕様
- 戻る操作は2通りある。戻る要素を決定すると1つ前の画面へ戻り、Cancelキーはカーソルを今の画面の戻る要素へ飛ばすだけで画面は変わらない。
- 操作はキーボードとゲームパッドだけ。画面の切り替えは演出なしの即時。

## 全体の流れ
```mermaid
sequenceDiagram
    participant Input as EditInput
    participant Cursor as EditCursorSystem
    participant MMgr as EditMenuManager
    participant VM as EditMenu_ViewModel
    participant PV as EditMenu_ParentView

    MMgr->>MMgr: Database3種のロード完了を購読し、画面ごとの要素リストを作る
    MMgr->>Cursor: SetupData（画面・初期位置・最大・戻る要素の位置）
    MMgr-->>VM: 要素リスト
    VM->>VM: 要素種別からプレハブを引き「要素とGameObject」のペア列にする
    Input->>Cursor: MoveValue・Fire・Cancel
    Cursor->>MMgr: カーソル位置の要素の Confirmed()
    MMgr->>MMgr: 遷移先を決め、Back履歴を積む／戻す
    VM-->>PV: ペア列・カーソル位置
    PV->>PV: 画面をSetActiveで切り替え、要素を差分更新し選択ハイライトを貼り直す
```

## 登場クラス
| クラス | 層 | 何をするか |
|---|---|---|
| `EditInput` | Model | Input Systemをラップし、4方向の押下・Fire・CancelをR3で公開 |
| `EditCursorSystem` | Model | 入力をカーソル移動と確定に変換。画面の中身は知らない（→ D-086） |
| `CursorSetupData` | Model | 画面1つぶんのカーソル条件を持つ `readonly struct` |
| `EditMenuManager` | Model | 中核。画面ごとの要素リスト生成・確定時の遷移先決定・`Stack` によるBack履歴 |
| `IEditMenuElement` | Model（抽象） | 要素1件の共通面。画面ごとの要素が固有データと確定通知を持つ（→ D-089） |
| `EditUiManager` | Model | 要素種別→プレハブの辞書を組む |
| `EditMenu_ViewModel` | ViewModel | 要素リストとプレハブ辞書を突き合わせてペア列にするだけ |
| `EditMenu_ParentView` | View | 画面の切り替え・要素の差分更新・選択ハイライトの一元管理（→ D-094） |
| `EditMenu_ChildView` | View（抽象） | 要素1件の表示 |

## 気をつける点
- **Edit画面で日本語を出すTMPは `SoukouMincho SDF` にする。** TMP既定のフォントは日本語の字形を持たず化ける。
- Viewのプレハブ作成・シーン配置・`ScreenRoot`／座標リストのInspector配線はUnity Editor側の手作業。

## やらないこと
- 画面遷移の演出
- マウス・タッチ操作
