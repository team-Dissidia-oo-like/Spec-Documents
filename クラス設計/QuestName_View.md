---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/QuestName_View.cs
---

# QuestName_View

## 概要
- 戦闘開始演出の冒頭に表示するクエスト名のView。Canvas配下に置いたTMP_Textへ、[BattleIntro_ViewModel](BattleIntro_ViewModel.md)`.QuestName`(Edit画面で選択されたミッション名)を流し込むだけの薄いクラス。
- **表示・非表示のタイミングはこのクラスが持たない。** Timeline(`BattleIntroDirector`)のActivation Trackがこのオブジェクトにバインドされており、冒頭で表示したい区間だけクリップが置かれる。フェードや表示秒数の調整もTimeline側で行うため、このクラスには表示時間に関するフィールドが無い。
- クエスト名が空文字の場合は自身を非アクティブにする。Edit画面を経由せず戦闘シーン単体でPlayした場合など、ミッションが未設定のときに空欄の枠だけが表示されるのを防ぐため。
- 他のクラスから依存注入されない(公開プロパティ・メソッドを持たない)ため、`BattleLifetimeScope`での`RegisterComponentInHierarchy`登録だけでは`Construct`が呼ばれない。`RegisterBuildCallback(resolver => resolver.Resolve<QuestName_View>())`で明示的にResolveして構築を強制している。

## フィールド/プロパティ
- `_questNameText : TMP_Text` — クエスト名を表示するテキスト。Inspectorで割り当てる。

## 各メソッドの解説

### Construct
- `[Inject]`が付与されたpublicメソッド。`viewModel.QuestName`が空文字またはnullなら`gameObject.SetActive(false)`して打ち切る。値があれば`_questNameText.text`へ代入する(`QuestName_View.cs:15-24`)。
- VContainerがDIコンテナ構築時に1回だけ呼び出す。Timelineの再生より前に実行されるため、Activation Trackで表示される時点では既にテキストが埋まっている。
- 引数
  - viewModel: [BattleIntro_ViewModel](BattleIntro_ViewModel.md)(クエスト名`QuestName`を持つ)がDIされる

## 用途
`BattleLifetimeScope`がシーン上のインスタンスをDIコンテナに登録し(`RegisterComponentInHierarchy<QuestName_View>()`)、あわせて`RegisterBuildCallback`で明示的にResolveする。

## 協働クラス
- [BattleIntro_ViewModel](BattleIntro_ViewModel.md) — 表示するクエスト名の取得元
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — 同じTimelineに駆動される兄弟のView。こちらはシグナルで、QuestName_ViewはActivation Trackで制御される
