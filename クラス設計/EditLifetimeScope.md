---
tags: [Edit, Model]
defined_file: Assets/Project/Scripts/Edit/EditLifetimeScope.cs
---

# EditLifetimeScope

## 概要
- VContainerによるEditシーンのDIコンテナ。`LifetimeScope`を継承し、`Configure`でEdit画面のModel/ViewModel/View/初期化エントリポイントの登録をまとめて行う。

## 登録内容 (`Configure`, `EditLifetimeScope.cs:6-22`)
- Model層(いずれも`Lifetime.Singleton`):
  - [EditMemberManager](EditMemberManager.md)
  - [EditCursorSystem](EditCursorSystem.md)
  - [EditMenuManager](EditMenuManager.md)
  - [EditUiManager](EditUiManager.md)
  - [EditInput](EditInput.md)
- ViewModel層: [EditMenu_ViewModel](EditMenu_ViewModel.md)(`Lifetime.Singleton`)
- View層: [EditMenu_ParentView](EditMenu_ParentView.md)を`RegisterComponentInHierarchy`で登録。`new`で生成するのではなく、シーン上に既に配置されているコンポーネントをVContainerが拾って解決する。
- エントリポイント: [EditInitializer](EditInitializer.md)を`RegisterEntryPoint`で登録(`IAsyncStartable`として起動時に呼ばれる)。

## 備考
- [MissionManager](MissionManager.md)はここには登録されていない(実体がコメントアウトされ未使用のため)。
- 登録順はコード上おおむね依存の低いものから高いものへ並んでいるが、VContainerの解決自体はコンストラクタ引数を見て自動で行われるため、登録順そのものに機能的な意味はない。
