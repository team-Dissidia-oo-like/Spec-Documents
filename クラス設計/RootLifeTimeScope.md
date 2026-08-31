---
tags: [Model]
defined_file: Assets/Project/Scripts/RootLifeTimeScope.cs
---

# RootLifeTimeScope

## 概要
- Edit画面・Battle画面のシーン遷移をまたいで生存し続けるVContainerのルートスコープ。`LifetimeScope`を継承し、`DontDestroyOnLoad`で自身のGameObjectをシーン遷移から保護する。
- ロード用シーン(初回起動シーンなど)にも配置されうるため、`Awake`で自分以外に既に`RootLifeTimeScope`が存在するかを`FindObjectsByType`でチェックし、2つ目以降のインスタンスは即座に破棄する多重生成防止ガードを持つ(`RootLifeTimeScope.cs:8-17`)。
- Edit→Battleのシーン遷移でパーティ編成データを引き継ぐ仕組みの土台。ここで`Singleton`として登録した[BattleSetupData](BattleSetupData.md)のインスタンスが、Edit画面側の`EditLifetimeScope`(別バッチ)配下・Battle画面側の[BattleLifetimeScope](BattleLifetimeScope.md)配下いずれからも同一インスタンスとして解決されることで、シーンをまたいだデータの受け渡しが成立する。

## Configureで行っていること(`RootLifeTimeScope.cs:19-33`)
- [CharacterDatabase](CharacterDatabase.md)・[MissionDatabase](MissionDatabase.md)・[EditUiDatabase](EditUiDatabase.md)をエントリーポイントとして`AsSelf`登録する。いずれもEdit画面が使うマスターデータのデータベース層で、ルートスコープに置くことでシーンをまたいで再ロードされずに済む。
- `BattleSetupData`を`Lifetime.Singleton`で登録する。エントリーポイントではなく単なるデータコンテナとしての登録であり、Edit画面での`Set`呼び出しとBattle画面での読み取りの橋渡し役を担う。

## 協働クラス
- [BattleSetupData](BattleSetupData.md): このスコープがSingleton登録する、シーンをまたいで共有される編成データ。
- [CharacterDatabase](CharacterDatabase.md) / [MissionDatabase](MissionDatabase.md) / [EditUiDatabase](EditUiDatabase.md): このスコープがエントリーポイントとして起動するEdit画面用マスターデータ層。
