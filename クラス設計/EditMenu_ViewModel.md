---
tags: [Edit, ViewModel]
defined_file: Assets/Project/Scripts/Edit/ViewModel/EditMenu_ViewModel.cs
---

# EditMenu_ViewModel

## 概要
- [EditMenuManager](EditMenuManager.md)が画面ごとに持つ`List<IEditMenuElement>`と、[EditUiManager](EditUiManager.md)が持つ`EditMenuType → EditMenuElementType → GameObject`の対応表を組み合わせ、Viewがそのまま`Instantiate`できる`List<(要素, プレハブGameObject)>`へ変換するだけの純粋な型変換層。ビジネスロジックは持たない。
- [EditCursorSystem](EditCursorSystem.md)由来の`MenuType`/`CurorIndex`/`ScrollDirection`もそのままReadOnlyReactivePropertyとして中継する。ViewModel自身がカーソル制御ロジックを持つわけではなく、View([EditMenu_ParentView](EditMenu_ParentView.md))がCursorSystemの状態を直接見ずに済むようにする窓口。

## 購読開始タイミングの制約(重要)
```csharp
// EditMenu_ViewModel.cs:19-39
editUiManager.IsLoadedUiComponents.Subscribe(isLoaded =>
{
    if(!isLoaded) return;
    _editUiComponents = editUiManager._editUiComponents;
    editMenuManager.MissionSelectElements.Subscribe(...);
    editMenuManager.DifficultySelectElements.Subscribe(...);
    editMenuManager.HomeElements.Subscribe(...);
    editMenuManager.CharacterSelectElements.Subscribe(...);
    editMenuManager.EnemyInformationElements.Subscribe(...);
});
```
コード中のコメント通り、`_editUiComponents`のロードが完了する前に各要素リストを購読してしまうと問題が起きる。`DifficultySelectElements`のように、[EditMenuManager](EditMenuManager.md)側のロード完了を待たずコンストラクタ内で即座に1回だけ確定する値(`InitializeDifficulty`)があるため、先に購読していると空の`_editUiComponents`を掴んだまま`GetElementObjectPairs`がプレハブを解決できず(あるいは例外を投げず空のまま)二度と更新されない。そのため`EditUiManager.IsLoadedUiComponents`がtrueになってから、内側で5つの要素リスト購読をまとめて開始する構造になっている。

## 主なフィールド・プロパティ
- `MenuType`(`ReadOnlyReactiveProperty<EditMenuType>`)/`CurorIndex`(`ReadOnlyReactiveProperty<int>`) — [EditCursorSystem](EditCursorSystem.md)の`CurrentCursorType`/`CursorIndex`をそのままReadOnly化して中継。`CurorIndex`はコード上の実際のプロパティ名で、"Cursor"のtypoと見られる(旧Notion設計ではこの誤字への言及なし)。
- `MissionMenuObjects`/`DifficultySelectMenuObjects`/`HomeMenuObjects`/`CharacterSelectMenuObjects`/`EnemyInformationMenuObjects` — いずれも`ReadOnlyReactiveProperty<List<(T, GameObject)>>`(Tは各画面のIEditMenuElement実装)。初期値は空リストで、`GetElementObjectPairs`の結果を随時セットする。5画面ぶんプロパティが分かれているが、生成ロジックは共通の`GetElementObjectPairs<T>`に集約している。
- `IsSelectedInformation`/`ScrollDirection` — [EditMenuManager](EditMenuManager.md)の`IsSelectedInformation`、[EditCursorSystem](EditCursorSystem.md)の`ScrollDirection`をそのまま中継。
- `_editUiComponents`(`Dictionary<EditMenuType, Dictionary<EditMenuElementType, GameObject>>`) — [EditUiManager](EditUiManager.md)の同名フィールドのロード完了後の参照を保持するローカルキャッシュ。

## GetElementObjectPairs\<T\>
```csharp
// EditMenu_ViewModel.cs:70-78
List<(T, GameObject)> GetElementObjectPairs<T>(List<T> elements) where T : IEditMenuElement
{
    List<(T, GameObject)> ans = new List<(T, GameObject)>();
    foreach (T element in elements)
    {
        ans.Add((element, _editUiComponents[element._menuType][element._editMenuElementType]));
    }
    return ans;
}
```
各要素の`_menuType`/`_editMenuElementType`をキーに`_editUiComponents`からプレハブを引き当てているだけで、存在しないキーを引いた場合の防御的な処理はない(該当プレハブが未登録なら`KeyNotFoundException`で例外になる)。ジェネリックにしているため5画面すべてで同じ実装を使い回せる。

## 協働クラス
- [EditMenuManager](EditMenuManager.md): 各画面の`List<IEditMenuElement>`実装リストの発生源。
- [EditUiManager](EditUiManager.md): `EditMenuType`→`EditMenuElementType`→プレハブの対応表の発生源。ロード完了フラグ(`IsLoadedUiComponents`)がこのクラスの購読開始タイミングを決める。
- [EditCursorSystem](EditCursorSystem.md): `MenuType`/`CurorIndex`/`ScrollDirection`の発生源。
- [EditMenu_ParentView](EditMenu_ParentView.md): このクラスをDI注入され、公開プロパティを購読して実際のGameObject生成・破棄・選択表示を行う唯一の消費者。
