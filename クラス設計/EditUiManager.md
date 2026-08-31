---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/Model/EditUiManager.cs
---

# EditUiManager

## 概要
- EditUiDatabaseからロードされたUIプレハブ群を、`EditMenuType`(画面) × `EditMenuElementType`(要素種別)の2次元Dictionaryに整理し直すクラス。ViewModel側が「この画面のこの要素種別にはどのプレハブを使うか」を引けるようにするための橋渡し役。
- ロード完了通知(`IsLoadedUiComponents`)を待ってから辞書を構築するため、Editシーンの他Modelクラスと同様にDB非同期ロードとの同期をReactivePropertyで行うパターンに沿っている。

## 主なフィールド
- `_isLoadedUiComponents`(`ReactiveProperty<bool>`, 公開名`IsLoadedUiComponents`) — 辞書構築が完了したかどうか。
- `_editUiComponents`(`Dictionary<EditMenuType, Dictionary<EditMenuElementType, GameObject>>`, `{get; private set;}`) — 画面ごとに、その画面で使う要素種別だけを絞り込んだプレハブ辞書。

## 各メソッドの解説

### コンストラクタ
- `editUiDatabase.IsLoadedEditUis`を購読し、ロード完了時に`_editUiComponents`を構築する。
- 各`EditMenuType`について、その画面で実際に使う`EditMenuElementType`のキーだけを`editUiDatabase.EditUiObjects`から拾って詰め直す。画面と要素種別の対応は[EditMenuManager](EditMenuManager.md)の`InitializeXxx`群が組む要素リストの構成と一致させてある:
  - MissionSelect: MissionFrame
  - DifficultySelect: Back, MissionDifficulty
  - Home: Back, CharacterFrame, EnemyFrame, Submit
  - CharacterSelect: Back, Character
  - EnemyInformation: Back, EnemyInformation
- 構築完了後、`_isLoadedUiComponents.Value = true`で通知する。

## 協働クラス
- EditUiDatabase: プレハブのロード元(このクラス外の通常クラス)。
- [EditMenuManager](EditMenuManager.md): 画面ごとの要素種別構成が対応関係にある(直接の参照関係はない)。
