---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/CharacterFrame_ChildView.cs
---

# CharacterFrame_ChildView

## 概要
Home画面のパーティ枠(CharacterFrame)1つぶんの表示を担う[EditMenu_ChildView](EditMenu_ChildView.md)の具象クラス。`Setup`で渡された`IEditMenuElement`を`HomeElement`にダウンキャストし、そのスロットにキャラクターが割り当て済みかどうかでアイコン表示/空枠表示を切り替える。

## 主なフィールド
- `_iconImage`(`Image`) — 割り当てられたキャラクターのアイコンを表示する。
- `_emptySlotIndicator`(`GameObject`) — 未割り当てスロットであることを示す表示物(空枠アイコン等)。

## Setup
```csharp
// CharacterFrame_ChildView.cs:9-26
public override void Setup(IEditMenuElement element)
{
    var homeElement = element as HomeElement;
    if (homeElement == null)
    {
        Debug.LogError($"CharacterFrame_ChildViewにHomeElement以外が渡されました: {element.GetType()}");
        return;
    }

    bool isEmpty = homeElement._playerDataAsset == null;
    _emptySlotIndicator.SetActive(isEmpty);
    _iconImage.gameObject.SetActive(!isEmpty);

    if (!isEmpty)
    {
        _iconImage.sprite = homeElement._playerDataAsset.Icon;
    }
}
```
`HomeElement._playerDataAsset`が`null`かどうかだけで「空きスロット」と「割り当て済み」を判定する。割り当て済みの場合は`PlayerDataAsset.Icon`(親クラス`CharacterDataAsset`の`Sprite`フィールド)をそのまま`_iconImage.sprite`に設定する。渡された要素が`HomeElement`でない場合はエラーログを出して何もしない(例外は投げない)。

## 呼び出しタイミング
Home画面の[EditMenu_ParentView](EditMenu_ParentView.md)による差分更新のたびに呼ばれる。プレイヤーの割り当ては[EditMenuManager](EditMenuManager.md)の`SetPlayer`が`HomeElement._playerDataAsset`を直接書き換えて`_homeElements.ForceNotify()`することで反映されるため、このクラス自身は割り当てロジックを持たず、常に渡された`HomeElement`の現在値を素直に表示するだけ。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md): 継承元。選択ハイライトの表示ロジックはこちらに任せている。
- [IEditMenuElement](IEditMenuElement.md): `Setup`引数の宣言型(実体は`HomeElement`)。
