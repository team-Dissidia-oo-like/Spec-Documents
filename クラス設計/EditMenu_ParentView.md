---
tags: [Edit, View]
defined_file: Assets/Project/Scripts/Edit/View/Menu/EditMenu_ParentView.cs
---

# EditMenu_ParentView

## 概要
- Edit画面5つ(MissionSelect/DifficultySelect/Home/CharacterSelect/EnemyInformation)すべてを束ねるView層のハブ。[EditMenu_ViewModel](EditMenu_ViewModel.md)をDI注入され、その公開プロパティを購読して「画面切り替え」「要素の差分Instantiate/Destroy」「選択ハイライトの一元管理」「スクロール方向の転送」を行う。
- 5画面ぶんの`_screenRoots`(ルートTransform)はシーンにあらかじめ配置されたものを使い、画面切り替えは`Destroy`ではなく`SetActive`で行う(`ChangeScreen`, `EditMenu_ParentView.cs:63-72`)。非アクティブな画面の要素インスタンスも`_instances`に保持し続ける設計。
- 要素の生成・破棄は差分更新方式で、`_instanceIndex`をキーに前フレームからの差分だけをInstantiate/Destroyする(`UpdateElements`, `EditMenu_ParentView.cs:75-103`)。同じインデックスに同じプレハブ由来の実体が残っていれば作り直さず`Setup`だけ呼び直す。

## 主なフィールド
- `_screenRoots`(`List<ScreenRoot>`, Inspector設定) — `EditMenuType`と画面ルートTransformの対応表。
- `_elementPositions`(`List<MenuElementPosition>`, Inspector設定) — `EditMenuType`ごとにインデックス順で並べたanchoredPositionのリスト。動的計算はせずInspectorの初期値をそのまま参照する。
- `_instances`(`Dictionary<EditMenuType, Dictionary<int, ChildViewEntry>>`) — 画面ごとに「index → 生成済みChildViewの実体」を持つ対応表。非アクティブな画面の分も保持し続ける。
- `_viewModel`([EditMenu_ViewModel](EditMenu_ViewModel.md)) / `_currentMenuType`(`EditMenuType`) — DI注入されたViewModelと、現在表示中の画面種別。

同ファイル内に3つの補助クラスが定義されている。
- `ChildViewEntry` — Instantiateした1要素分の実体(`Instance`/`ChildView`/`Prefab`)。`Prefab`は差分更新時に「作り直しが必要か」の判定に使う。
- `ScreenRoot` — `EditMenuType`とルートTransformの1組(Inspector用)。
- `MenuElementPosition` — `EditMenuType`ごとのindex→anchoredPositionリスト(Inspector用)。

## 各メソッドの解説

### Construct (DI)
`[Inject]`で`EditMenu_ViewModel`を受け取り、以下を購読する。
- `MenuType` → `ChangeScreen`
- `MissionMenuObjects`/`DifficultySelectMenuObjects`/`HomeMenuObjects`/`CharacterSelectMenuObjects`/`EnemyInformationMenuObjects` → いずれも共通の`UpdateElements`へ(5画面ぶんSubscribeは分かれているが、中身は1メソッドに集約)
- `CurorIndex` → `UpdateSelection`
- `ScrollDirection` → `UpdateScrollDirection`

### ChangeScreen
`_currentMenuType`を更新し、全`ScreenRoot`を舐めて対象画面だけ`SetActive(true)`、他は`false`にする。前画面はDestroyせずSetActiveのみで残す設計。

### UpdateElements\<T\>
```csharp
// EditMenu_ParentView.cs:82-97 (要約)
foreach ((T element, GameObject prefab) in elementObjectPairs)
{
    int index = element._instanceIndex;
    livingIndexes.Add(index);

    if (entries.TryGetValue(index, out var entry) && entry.Prefab == prefab)
    {
        if (entry.ChildView != null) entry.ChildView.Setup(element);
    }
    else
    {
        DestroyEntry(entries, index);
        entries[index] = CreateEntry(menuType, prefab, element);
    }
}
DestroyMissingEntries(entries, livingIndexes);
UpdateSelection(_viewModel.CurorIndex.CurrentValue);
```
その画面の`_instanceIndex`ごとに「既存インスタンスがあり、かつプレハブが同一か」を見て、同一なら`Setup`のみ再実行、異なれば(あるいは無ければ)破棄して作り直す。最後に今回のリストに含まれなかったindexを`DestroyMissingEntries`で破棄し、新規生成分は非選択状態で始まるため`UpdateSelection`を貼り直す。

### UpdateSelection
```csharp
// EditMenu_ParentView.cs:39-48
void UpdateSelection(int cursorIndex)
{
    if (!_instances.TryGetValue(_currentMenuType, out var entries)) return;
    foreach (var entry in entries)
    {
        if (entry.Value.ChildView == null) continue;
        entry.Value.ChildView.SetSelected(entry.Key == cursorIndex);
    }
}
```
選択状態はこのParentViewが一元管理する(各ChildView側では持たない)。差分更新の前回選択を個別追跡せず、現在画面の全要素を毎回総なめして`SetSelected`し直しているのは、コードコメント曰く「差分ベースで前回選択を追跡すると、選択中だった要素自体が差分更新で消えているケースを見逃す可能性がある」ため。

### UpdateScrollDirection
EnemyInformation画面の全ChildViewへ、スクロールモード中の押下方向を毎回転送する。コメントに「#71の決定通り」とあり、EnemyInformation本文スクロール機能向けの仕組み。

### CreateEntry / DestroyEntry / GetRoot / GetPosition
`CreateEntry`は`Instantiate`後、`RectTransform`に`GetPosition`で求めたInspector設定位置を反映し、`EditMenu_ChildView`コンポーネントを取得して`Setup(element)`を呼ぶ。要素の中身はDI注入ではなく`Setup`引数で明示的に渡す設計(コメント曰く「2番の決定通り」)。`RectTransform`や`EditMenu_ChildView`が見つからない場合は`Debug.LogError`のみで例外は投げない。`GetRoot`/`GetPosition`はそれぞれ`_screenRoots`/`_elementPositions`から対応するMenuTypeのエントリを探し、見つからなければエラーログを出して`null`/`Vector2.zero`を返す。

## 協働クラス
- [EditMenu_ViewModel](EditMenu_ViewModel.md): 唯一のDI依存。画面種別・要素ペアリスト・カーソル位置・スクロール方向の全供給元。
- [EditMenu_ChildView](EditMenu_ChildView.md): `CreateEntry`でInstantiateしたGameObjectから取得するコンポーネント。実体は[CharacterFrame_ChildView](CharacterFrame_ChildView.md)や[MissionFrame_ChildView](MissionFrame_ChildView.md)などの具象クラス。
- [IEditMenuElement](IEditMenuElement.md): `UpdateElements<T>`のジェネリック制約に使う共通インターフェース。
