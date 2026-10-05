# 設計判断: シーン遷移・DI

## 関連ページ
- [システム: シーン遷移・DI](../システム/シーン遷移・DI.md) — 仕様・全体の流れ・登場クラス
- [設計判断の尺度](README.md) — ゲート・可逆性・出自の定義
- [設計判断: 横断](横断.md) — 共通処理になっていないのに同じことを繰り返している判断
- [設計判断: 編成・ミッション選択](編成・ミッション選択.md) — Edit画面側の判断はこちら

## 横断から適用されている判断
このシステムは[横断](横断.md)の以下の項目にも従っている。**共通処理ではないので、コードを辿っても繋がりは見えない。**

- [D-013](横断.md) — 誰にも注入されないクラスは `RegisterBuildCallback` で構築を強制する（`BattleLifetimeScope` の末尾2行がこの形。`BattlePauseCursorSystem`・`BattleResultManager`）
- [D-012](横断.md) — 個別ロジックは抽象ScriptableObject + 派生クラスで表現する（このシステム自身は使っていないが、**派生アセットを `[CreateAssetMenu]` でアセット化する前提がDI登録の形を決めている**。マスターデータはコンテナに登録せず `MissionDataAsset` 等の参照として持ち回る）

## D-080 シーンを越える状態はBattleSetupData 1つに限り、DIコンテナ経由で渡す
`不可逆` / `設計`
- **決定**: `RootLifeTimeScope` を `DontDestroyOnLoad` で永続化し、そこに `BattleSetupData` を `Lifetime.Singleton` で登録する。Edit側とBattle側は同じインスタンスを注入される。
- **代替案**: `static` なクラス変数に編成を置く。`PlayerPrefs`／`JsonUtility` でシリアライズする。`DontDestroyOnLoad` したデータ専用GameObjectを置いて `FindObjectOfType` で拾う。
- **理由**: `static` と `FindObjectOfType` はどちらもテストで差し替えができず、どこからでも書けるので書き換え元が追えない。`PlayerPrefs` は毎回のシリアライズが要らない（アプリを閉じたら消えてよい）データに対して重い。DI経由ならコンストラクタ引数に現れるので、誰がこの状態を読んでいるかがコンパイル時に分かる。
- **覆すなら**: 覆さない。シーン間で渡したいものが増えても、`RootLifeTimeScope` に同じ形で足せばよい。ただし **`RootLifeTimeScope` に置いた状態は全シーンから見えてしまう**ので、増えてきたら「どのシーン間の受け渡しか」を型名で区別する必要がある。
- **補足**: [ticket-78](https://app.notion.com/p/3bc5414bc8b7803692b0d6b615c7add5)。

## D-081 BattleSetupDataは使用後にクリアせず、空かどうかをデバッグ投入の判定に使う
`局所的` / `設計`
- **決定**: `BattleSetupData` は `Set()` で上書きするだけの可変コンテナにし、Battle側が読んだあともクリアしない。`BattleLifetimeScope` は「`Players` も `Enemies` も空なら、Inspectorの仮データで埋める」という条件でデバッグ用の投入を行う。
- **代替案**: 読み出し後にクリアして、未設定のまま戦闘へ入ったら例外にする。あるいはイミュータブルにして遷移ごとに新しいインスタンスを作る。
- **理由**: クリアすると「Edit画面を経由していない＝単体Play」と「Edit画面を経由したが読み終わった」が区別できなくなり、仮データ投入の判定に別のフラグが必要になる。クリアしないことで**判定が「空かどうか」だけで済む**。
- **覆すなら**: シーン間で渡す状態が2つ目になったとき。「空かどうか」を複数のデータで見るのは破綻しやすいので、そのときは明示的な「未設定」フラグへ移す。
- **補足**: 副作用として、Editへ戻ったあともEdit側が上書きするまで前回の編成が残る。実害は出ていないが、[システム側の「気をつける点」](../システム/シーン遷移・DI.md)に明記してある。

## D-082 子スコープの親解決をFindParent()でstatic Instanceを直接返す形にする
`局所的` / `実機`
- **決定**: `BattleLifetimeScope`／`EditLifetimeScope` が `FindParent()` をオーバーライドし、`RootLifeTimeScope.Instance` をそのまま返す。`Instance` がまだ無い場合は `null` を返して従来の `parentReference` による型検索にフォールバックさせる。
- **代替案**: Inspectorの `parentReference`（TypeName指定）に任せる（従来の実装）。あるいはシーンごとに `RootLifeTimeScope` を置かず、Edit起動時に必ず1つだけ生成する形に作り替える。
- **理由**: 従来の型検索は内部で `FindAnyObjectByType` を使うため、**シーン読込み直後の1フレームだけ永続化された本体とシーン側に置かれた予備が共存する間、どちらが返るかが不定だった。** 予備側（直後に自壊する方）が親として掴まれると、子スコープのコンテナが破棄済みの親を参照して以降の解決が全滅する。`static` 参照なら重複ガードを通った本体だけが入っているので一意に決まる。
- **覆すなら**: 覆さない。**`Instance` を `null` に戻す後始末を足すと型検索へフォールバックして同じ不具合が再発する**ので、ライフサイクルをいじるときは注意する。
- **補足**: [ticket-171](https://app.notion.com/p/3d65414bc8b78102beacf783cd0fb059)。「Battle→Edit遷移（リタイア）後にEdit画面が何も描画されなくなる」という形で現れた。再現が1フレームの競合だったため、**動かして初めて分かった類の判断**。

## D-083 Edit→Battleの遷移発火はEditMenuManagerに置く
`局所的` / `レビュー`
- **決定**: Submit要素の確定を処理する `EditMenuManager.OnHomeConfirmed` の中で、`BattleSetupData.Set()` と `SceneManager.LoadSceneAsync()` を続けて呼ぶ。
- **代替案**: エントリポイントクラス（`EditInitializer`）が `Submited` を購読して遷移を行う（当初の実装、[PR 119](https://github.com/team-Dissidia-oo-like/Dissidia-oo-like/pull/119)）。
- **理由**: 確定時の判断（味方0人なら何もしない／どのミッションのシーンへ行くか）はすでに `EditMenuManager` が持っている情報なので、遷移だけを別クラスへ分けると**同じ情報を2箇所から読むことになる。** PRレビューでの指摘を受けて移設した。
- **覆すなら**: `EditMenuManager` の肥大化が問題になったとき。そのときは遷移だけを担うServiceへ切り出す（Battle側の `BattleResultService`／`BattleRetireService` と同じ形）。
- **補足**: 移設後の `EditInitializer` は空実装になり、[ticket-152](https://app.notion.com/p/3d45414bc8b78155ba68fcb44f5fac85)で削除された（→ D-084）。

## D-084 Editシーンには初期化エントリポイントを置かない
`局所的` / `実機`
- **決定**: `EditLifetimeScope` は `RegisterEntryPoint` を使わない。各Managerの構築は `RegisterComponentInHierarchy<EditMenu_ParentView>()` のDI解決チェーン（ParentView → ViewModel → EditMenuManager → EditMemberManager）が兼ね、初期化のトリガーは各Managerのコンストラクタが購読するDatabaseのロード完了通知に任せる。
- **代替案**: `IAsyncStartable` な `EditInitializer` を `RegisterEntryPoint` で登録する（当初の実装）。Battle側の `BattleInitializer` と形を揃えられる。
- **理由**: `EditInitializer.StartAsync` が空実装のまま何もしていないことが判明し、**それでもEdit画面が動いていた**＝解決チェーンが構築を強制していたことが分かったため。Battle側と違ってEditには「起動したら走り出す非同期ループ」が無く、入力待ちだけなのでエントリポイントが要らない。
- **覆すなら**: Edit画面に起動時の非同期処理（セーブデータの読み込みなど）を足すとき。そのときはBattle側と同じ `RegisterEntryPoint` 形に戻す。
- **補足**: 発端は[ticket-69](https://app.notion.com/p/3b65414bc8b78141a500fa2d415400f7)（`EditInitializer.Initialize()` がVContainerから呼ばれない）で、[ticket-73](https://app.notion.com/p/3b85414bc8b78165bf6eca4e0ecf2327)のDI周り修正を経て[ticket-152](https://app.notion.com/p/3d45414bc8b78155ba68fcb44f5fac85)で削除した。**「呼ばれないまま動いていた」ことに気づいたのは動かして確認した結果**なので出自は `実機`。[横断 D-013](横断.md)（誰にも注入されないクラスは構築されない）の裏返しにあたる。

---

## ゲートで落とした候補

| 候補 | 落とした理由 |
|---|---|
| デバッグ用仮データの投入を `RegisterBuildCallback` の一番先頭に登録する | 「登録順の単一チェーンなので `RegisterEntryPoint` より後だと例外になる」という理由がコードコメントに書かれている（Q2）。事実は[システム側の「気をつける点」](../システム/シーン遷移・DI.md)に記載 |
| `RootLifeTimeScope.Awake` で重複インスタンスを自壊させる | `DontDestroyOnLoad` した上で各シーンにも置く構成の帰結で、代替案が実在しない（Q1） |
| 遷移先シーン名を `MissionDataAsset.BattleSceneName` に持たせる | ミッションごとに戦闘シーンが違うという仕様の帰結（Q1） |
| Databaseを `RegisterEntryPoint().AsSelf()` で登録する | Addressablesの非同期ロードを `IAsyncStartable` で回しつつ型で注入したいという帰結（Q2） |
| デバッグ用の仮データをInspector（`_debugPlayers`／`_debugEnemies`）で持つ | 開発用の仕組みで、Edit画面を経由せず戦闘シーン単体をPlayしたいという要求に対し代替案が実在しない（Q1） |
| `LoadSceneAsync` の完了を待たずに投げる | ロード画面を作らない前提の帰結（Q1）。境界は[システム側の「やらないこと」](../システム/シーン遷移・DI.md)に記載 |
| Viewを `RegisterComponentInHierarchy` でシーンから拾う | VContainerの定型で、シーンに配置済みのコンポーネントへ注入する手段が他に無い（Q1） |
