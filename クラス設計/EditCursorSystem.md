---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/EditCursorSystem.cs
---

# EditCursorSystem

## 概要
- Edit画面の「カーソルが今どのインデックスにあるか」だけを扱うクラス。各画面の要素の中身(具体的に何が並んでいるか)は知らず、[EditMenuManager](EditMenuManager.md)から渡される`CursorSetupData`(MenuType/InitialIndex/MaxIndex/BackIndex、`EditCursorSystem.cs:158-171`で定義されたreadonly struct)が持つ抽象的な数値だけでカーソル移動を成立させる。
- 確定操作(`Onconfirmed`)は、カーソル位置に対応する[IEditMenuElement](IEditMenuElement.md)を見つけて`.Confirmed()`を呼ぶところまでがこのクラスの責務で、確定後に画面がどう遷移するかは決めない。遷移判断は[EditMenuManager](EditMenuManager.md)側の`OnXxxConfirmed`ハンドラが担う。

## 主なフィールド
- `_editMenuManager`([EditMenuManager](EditMenuManager.md)) — `SetupData`/`IsSelectedInformation`の購読元であり、`Onconfirmed`/`OnCancel`で各画面の要素リストや`ExitScrollMode`を参照する。
- `_currentCursorType`(`ReactiveProperty<EditMenuType>`, 公開名`CurrentCursorType`) — 現在どの画面のカーソルを制御しているか。
- `_cursorIndex`(`ReactiveProperty<int>`, 公開名`CursorIndex`) — 現在のカーソル位置。View側はこれを購読してハイライト表示を更新する。
- `_scrollDirection`(`ReactiveProperty<int>`, 公開名`ScrollDirection`) — EnemyInformationのスクロールモード中に押されている方向(-1:上/0:なし/1:下)。px換算やdeltaTime計算はView側の責務で、ここでは方向だけを持つ。
- `_maxIndex`/`_backIndex`(int, 非公開) — 現在の画面のカーソル可動範囲とBack遷移先インデックス。`OnMenuChanged`で`CursorSetupData`から都度更新される。
- `CharacterSelectColumns`(const int = 3) — CharacterSelect画面のグリッド列数。

## 各メソッドの解説

### コンストラクタ
- `editInput.MoveValue`/`OnFireEvent`/`OnCancelEvent`を購読し、それぞれ`OnCursorMoved`/`Onconfirmed`/`OnCancel`へ委譲する。
- `editMenuManager.SetupData`を購読し、`MenuType`が変わったときだけ`_currentCursorType`を更新して`OnMenuChanged`を呼ぶ(同じ画面内での再初期化と区別するためのガード)。
- `editMenuManager.IsSelectedInformation`を購読し、スクロールモードを抜けたら`_scrollDirection`を0に戻す。「押しっぱなしのキーが残っていてもスクロールを止める」ためのコメントが付いている。

### OnCursorMoved (`EditCursorSystem.cs:49-83`)
- EnemyInformation画面でかつスクロールモード中(`_editMenuManager.IsSelectedInformation.CurrentValue`)は、上下入力をカーソル移動ではなく`_scrollDirection`の設定として扱い、即returnする(テキストスクロールとカーソル移動の入力を排他にするため)。
- それ以外は画面種別ごとに移動方向を計算:
  - MissionSelect/DifficultySelect/EnemyInformationは左右のみの1次元移動。
  - Homeは上下左右すべてを±1として扱う1次元移動。
  - CharacterSelectのみ`MoveCharacterSelectCursor`へ委譲。

### MoveCharacterSelectCursor (`EditCursorSystem.cs:87-113`)
- インデックス0を「グリッドの外側にあるBack」とみなし、1以降を`CharacterSelectColumns`(3)列のグリッドとして行・列に変換して移動する専用ロジック。
- 先頭行の列0から左入力でBackへ戻る、他の行の列0からはこれ以上左に動けない、グリッド範囲外や存在しないマスへは動かさない、といった境界条件を個別に処理している。他の画面と異なり2次元的な移動が必要なため、専用メソッドとして分離されている。

### Onconfirmed / FindElement (`EditCursorSystem.cs:114-135`)
- 現在の画面種別に応じて対応する要素リスト([EditMenuManager](EditMenuManager.md)の`MissionSelectElements`等)から`FindElement`でカーソル位置と一致する[IEditMenuElement](IEditMenuElement.md)を線形探索し、見つかれば`.Confirmed()`を呼ぶ。
- 遷移先の決定はしない(要素の`Confirmed()`がイベント発火するだけで、実際にどう遷移するかは[EditMenuManager](EditMenuManager.md)側の購読ハンドラが決める)。

### OnCancel (`EditCursorSystem.cs:136-148`)
```csharp
// スクロールモード中かどうかの判断とカーソル移動を同じハンドラで行う。
// 別々にSubscribeすると、EditMenuManager側の状態変更が先に走った場合にここで読む値が食い違う
if(_editMenuManager.IsSelectedInformation.CurrentValue)
{
    _editMenuManager.ExitScrollMode();
    return;
}
if(_backIndex < 0) return;
_cursorIndex.Value = _backIndex;
```
スクロールモード中は[EditMenuManager](EditMenuManager.md)の`ExitScrollMode()`を呼ぶだけでカーソルは動かさない。通常時は`_backIndex`へカーソルを飛ばす(実際の画面遷移自体は、その後Back要素が確定されたときに[EditMenuManager](EditMenuManager.md)側で行われる)。

### OnMenuChanged (`EditCursorSystem.cs:149-156`)
- `CursorSetupData.InitialIndex`でカーソルを初期化し、`_maxIndex`/`_backIndex`を更新する。
- 遷移前後でInitialIndexの値が偶然同じだとReactivePropertyの変更通知が飛ばず選択表示が更新されないため、`_cursorIndex.ForceNotify()`で明示的に再通知している。

## 協働クラス
- [EditMenuManager](EditMenuManager.md): `SetupData`/`IsSelectedInformation`の購読元、確定時の要素リスト参照元、Cancel時の`ExitScrollMode`呼び出し先。
- EditInput: 入力イベント(移動/確定/キャンセル)の供給元(下記[EditInput](EditInput.md)参照)。
- [IEditMenuElement](IEditMenuElement.md): 確定操作の対象。
