---
tags: [Edit, View, 派生クラス]
defined_file: Assets/Project/Scripts/Edit/View/Menu/ChildViews/MissionFrame_ChildView.cs
---

# MissionFrame_ChildView

## 概要
MissionSelect画面のミッション一覧エントリ1つぶんの表示を担う[EditMenu_ChildView](EditMenu_ChildView.md)の具象クラス。`Setup`で渡された`IEditMenuElement`を`MissionSelectElement`にダウンキャストし、ミッション名を表示するだけの単純なクラス。

## 主なフィールド
- `_nameText`(`TMP_Text`) — ミッション名の表示先。

## Setup
```csharp
// MissionFrame_ChildView.cs:8-18
public override void Setup(IEditMenuElement element)
{
    var missionSelectElement = element as MissionSelectElement;
    if (missionSelectElement == null)
    {
        Debug.LogError($"MissionFrame_ChildViewにMissionSelectElement以外が渡されました: {element.GetType()}");
        return;
    }

    _nameText.text = missionSelectElement._missionData.Name;
}
```
`MissionSelectElement._missionData`(`MissionDataAsset`)の`Name`をそのまま`_nameText.text`へ設定するのみ。[CharacterFrame_ChildView](CharacterFrame_ChildView.md)と同様、キャスト失敗時はエラーログを出して処理を打ち切る。アイコンやサムネイル等、名前以外のミッション情報はこのクラスでは扱っていない。

## 協働クラス
- [EditMenu_ChildView](EditMenu_ChildView.md): 継承元。
- [IEditMenuElement](IEditMenuElement.md): `Setup`引数の宣言型(実体は`MissionSelectElement`)。
- [MissionDataAsset](MissionDataAsset.md): `MissionSelectElement._missionData`の型。表示するミッション名の実データ源。
