# Edit画面(編成・ミッション選択)

## 概要
Edit画面は、プレイヤーがミッション・難易度・自軍編成を決定し、Submitで次のBattleシーンへ遷移するまでを担当する画面。1つの`GameObject`ツリー上に5つの論理画面(`EditMenuType`)を同居させ、Model層が管理する「今どの画面のどの要素にカーソルがあるか」という状態をView層が忠実に描画する構成になっている。Battleシーン自体への遷移後の処理は対象外(Edit側の発火点のみ扱う。詳細は[Edit→Battleシーン遷移仕組み](Edit→Battleシーン遷移仕組み.md)参照)。

対象コード: `Assets/Project/Scripts/Edit/` 以下一式。関連チケットは#59〜#76(Edit画面リファクタリング・実装群)。

```mermaid
sequenceDiagram
    participant Input as EditInput
    participant Cursor as EditCursorSystem
    participant MM as EditMenuManager
    participant Mem as EditMemberManager
    participant VM as EditMenu_ViewModel
    participant UiMgr as EditUiManager
    participant PV as EditMenu_ParentView
    participant Setup as BattleSetupData

    Note over MM: 起動時、MissionDatabase/CharacterDatabaseのロード完了を購読
    MM->>MM: InitializeMissionSelect / InitializeCharacterSelect

    Note over Input,PV: 通常操作(全画面共通パターン)
    Input->>Cursor: MoveValue 通知
    Cursor->>Cursor: 画面種別ごとの移動ロジックでcursorIndex更新
    Input->>Cursor: Confirm(Fire)
    Cursor->>MM: 現在要素.Confirmed() 発火
    MM->>MM: OnXxxConfirmed(遷移先/編成状態を決定)
    MM->>Mem: (CharacterSelect確定時)PlayerMembersを更新
    MM->>Cursor: 新しいCursorSetupData(SetupData)を通知
    Cursor->>Cursor: cursorIndexをInitialIndexにリセット
    MM-->>VM: 要素リスト変化を通知
    VM->>UiMgr: 要素種別→プレハブを解決
    VM-->>PV: (要素, GameObject)ペア列
    PV->>PV: 差分更新(Instantiate/Destroy)+選択ハイライト再描画

    Note over MM,Setup: Home画面でSubmit確定
    MM->>Mem: PlayerMembers件数チェック
    MM->>Setup: Set(PlayerMembers, EnemyMembers)
    MM->>MM: SceneManager.LoadSceneAsync(BattleSceneName)
```

## クラス図
```mermaid
classDiagram
    class EditInput {
        +Dictionary~Vector,bool~ MoveValue
    }
    class EditCursorSystem {
        +ReactiveProperty~int~ CursorIndex
        +OnCursorMoved()
        +OnConfirmed()
        +OnCancel()
    }
    class EditMenuManager {
        +Stack~CursorSetupData~ _cache
        +InitializeXxx()
        +OnXxxConfirmed()
    }
    class EditMemberManager {
        +ReactiveProperty~List~ PlayerMembers
        +ReactiveProperty~List~ EnemyMembers
    }
    class EditUiManager {
        +bool IsLoadedUiComponents
        +GameObject Resolve(menuType, elementType)
    }
    class EditMenu_ViewModel {
        +GetElementObjectPairs~T~()
    }
    class EditMenu_ParentView {
        +ChangeScreen()
        +UpdateElements()
        +UpdateSelection()
    }
    class EditMenu_ChildView
    class CharacterFrame_ChildView
    class MissionFrame_ChildView
    class IEditMenuElement {
        <<interface>>
        +Confirmed()
    }
    class EditLifetimeScope
    class MissionManager
    class MissionDatabase
    class CharacterDatabase
    class EditUiDatabase
    class BattleSetupData

    EditLifetimeScope --> EditMenuManager : DI登録
    EditLifetimeScope --> EditMemberManager : DI登録
    EditLifetimeScope --> EditCursorSystem : DI登録
    EditLifetimeScope --> EditUiManager : DI登録
    EditLifetimeScope --> EditInput : DI登録
    EditCursorSystem --> EditInput : MoveValue購読
    EditCursorSystem --> EditMenuManager : SetupData購読/要素Confirmed呼び出し
    EditMenuManager --> EditMemberManager : 編成結果を更新
    EditMenuManager --> MissionDatabase : ロード完了購読
    EditMenuManager --> CharacterDatabase : ロード完了購読
    EditMenuManager --> BattleSetupData : Submit時にSet
    EditMenu_ViewModel --> EditMenuManager : 要素リストを購読
    EditMenu_ViewModel --> EditUiManager : プレハブ解決
    EditMenu_ParentView --> EditMenu_ViewModel : (要素,GameObject)購読
    EditMenu_ParentView --> EditMenu_ChildView : 生成/破棄
    EditMenu_ChildView <|-- CharacterFrame_ChildView
    EditMenu_ChildView <|-- MissionFrame_ChildView
    CharacterFrame_ChildView --> IEditMenuElement
    MissionFrame_ChildView --> IEditMenuElement
    EditUiManager --> EditUiDatabase : プレハブロード
    MissionManager ..> EditMenuManager : (未配線・未使用)
```

## 画面構成(`EditMenuType`)
[EditMenuManager](../クラス設計/EditMenuManager.md)の`EditMenuManager.cs:387-394`で定義される5画面。遷移は基本的に一本道+Backでの巻き戻し。

```c#
public enum EditMenuType
{
    MissionSelect,
    DifficultySelect,
    Home,
    CharacterSelect,
    EnemyInformation
}
```

- **MissionSelect**: 挑戦するミッション一覧(横一列)。Back要素を持たない最初の画面。
- **DifficultySelect**: 選んだミッションの難易度選択(Normal/Hard)。Back要素あり。
- **Home**: 自軍3枚(CharacterFrame)+選択難易度の敵編成(EnemyFrame可変数)+Submitボタンを並べたグリッド。編成の起点画面。
- **CharacterSelect**: Homeの空き枚に割り当てるプレイヤーキャラクター一覧。
- **EnemyInformation**: Home上の敵枚を選択したときに開く敵詳細(アイコン+説明文のスクロール表示)。

遷移フロー: `MissionSelect → DifficultySelect → Home ⇄ {CharacterSelect, EnemyInformation}`。CharacterSelectとEnemyInformationはHomeから見て「一番深い階層」で、確定後は必ずHomeへ戻る(`EditMenuManager.cs:336`のコメント参照)。

## アーキテクチャ
VContainerによるDI、R3(Rx)によるリアクティブ通知、MVVM(Model/ViewModel/View)の3層分離という構成。

### DI登録([`EditLifetimeScope`](../クラス設計/EditLifetimeScope.md)、`EditLifetimeScope.cs:1-23`)
```c#
public class EditLifetimeScope : LifetimeScope
{
    protected override void Configure(IContainerBuilder builder)
    {
        // --- Model ---
        builder.Register<EditMemberManager>(Lifetime.Singleton);
        builder.Register<EditCursorSystem>(Lifetime.Singleton);
        builder.Register<EditMenuManager>(Lifetime.Singleton);
        builder.Register<EditUiManager>(Lifetime.Singleton);
        builder.Register<EditInput>(Lifetime.Singleton);

        // --- ViewModel ---
        builder.Register<EditMenu_ViewModel>(Lifetime.Singleton);
        // --- View ---
        builder.RegisterComponentInHierarchy<EditMenu_ParentView>();
    }
}
```

すべてSingletonで、画面がアクティブな間は1インスタンスが状態を持ち続ける。[`EditMenu_ParentView`](../クラス設計/EditMenu_ParentView.md)だけはシーン上のコンポーネントを`RegisterComponentInHierarchy`で拾う形で、通常の`new`ではなくシーンに置かれた実体にDIする。

明示的なエントリポイント(`RegisterEntryPoint`)は登録されていない。Edit画面自体の初期化トリガーは各Managerのコンストラクタと、そこから購読している[`CharacterDatabase`](../クラス設計/CharacterDatabase.md)/[`MissionDatabase`](../クラス設計/MissionDatabase.md)/[`EditUiDatabase`](../クラス設計/EditUiDatabase.md)(いずれも別スコープの`IAsyncStartable`、Addressablesロード完了で`IsLoaded〇〇`をtrueにする)側の非同期ロード完了通知に委ねられている。[`EditMenu_ParentView`](../クラス設計/EditMenu_ParentView.md)がシーン上で解決される際のDI解決チェーン([`EditMenu_ViewModel`](../クラス設計/EditMenu_ViewModel.md)→[`EditMenuManager`](../クラス設計/EditMenuManager.md)→[`EditMemberManager`](../クラス設計/EditMemberManager.md))が各Managerの構築自体を強制するため、専用の初期化エントリポイントを必要としない。かつては`IAsyncStartable`実装の`EditInitializer`が`RegisterEntryPoint`で登録されていたが、`StartAsync`が空実装で何も行っておらず不要と判明したため`ticket-152`で削除された。

### Model層の責務分担
- [**`EditInput`**](../クラス設計/EditInput.md): 入力デバイス(`PlayerInputActions`)を`R3`の`ReactiveProperty`/`Subject`に変換するだけの層。移動は4方向の`bool`を持つ`Dictionary<Vector, bool>`として`MoveValue`に流す(`EditInput.cs:10-16`)。他のModelはInputSystemを直接知らない。
- [**`EditMenuManager`**](../クラス設計/EditMenuManager.md): 画面遷移・各画面の要素リスト生成・確定(Confirm)時のビジネスロジックを司る中核。各`EditMenuType`ごとに`InitializeXxx`(要素リスト構築)と`OnXxxConfirmed`(確定時の遷移先決定)のペアを持つ。
- [**`EditCursorSystem`**](../クラス設計/EditCursorSystem.md): `EditMenuManager`が公開する`SetupData`(現在画面のメタ情報)を購読し、入力に応じてカーソルインデックスを動かすだけに専念する。「どの画面がどんな要素を持つか」は一切知らず、`MaxIndex`/`BackIndex`という抽象化された数値だけを扱う。
- [**`EditMemberManager`**](../クラス設計/EditMemberManager.md): プレイヤー/敵の編成結果(`PlayerMembers`/`EnemyMembers`)を保持する。`EditMenuManager`が持つ`HomeElements`の変化を都度通知される側であり、循環依存を避けるため`EditMemberManager`から`EditMenuManager`を逆に購読することはしていない(`EditMemberManager.cs:33-34`のコメント、`EditMenuManager.cs:24-25`)。
- [**`EditUiManager`**](../クラス設計/EditUiManager.md): `EditUiDatabase`からロードした各`EditMenuElementType`用プレハブを`EditMenuType`×`EditMenuElementType`の二次元辞書に整理するだけの層。ViewModelがView用GameObjectを引くための参照テーブルを提供する。
- [**`MissionManager`**](../クラス設計/MissionManager.md): 現状全行コメントアウトされた未使用クラス(`MissionManager.cs`)。挑戦可能ミッションのフィルタリングを行う予定と注記があるが、Edit画面の現行フローには関与していない。

### ViewModel / View層
[`EditMenu_ViewModel`](../クラス設計/EditMenu_ViewModel.md)(`EditMenu_ViewModel.cs`)は、Modelが持つ「要素(`IEditMenuElement`)のリスト」と`EditUiManager`が持つ「要素種別→プレハブ」の辞書を突き合わせ、Viewが直接使える`List<(要素, GameObject)>`のペア列に変換するのが唯一の仕事。ロジックは持たず、Model⇄View間の型変換に徹している。

```c#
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

`EditUiManager.IsLoadedUiComponents`がtrueになってから各要素リストの購読を開始している点に注意(`EditMenu_ViewModel.cs:20-23`のコメント)。先に購読してしまうと、`DifficultySelectElements`のように読み込み完了前に1回だけ即時確定する値を取りこぼし、空の`_editUiComponents`を掴んだまま更新されなくなる不具合を避けるための順序担保。

[`EditMenu_ParentView`](../クラス設計/EditMenu_ParentView.md)(`EditMenu_ParentView.cs`)がView層の中心。5つの画面すべてのGameObjectをあらかじめシーン上(`_screenRoots`)に持ち、非アクティブな画面もDestroyせず`SetActive(false)`で温存する設計(`ChangeScreen`、`EditMenu_ParentView.cs:63-72`のコメント「4番の決定通り」)。要素の生成・破棄は差分更新方式で、`_instanceIndex`をキーに前回との差分だけInstantiate/Destroyする(`UpdateElements`、`EditMenu_ParentView.cs:75-103`)。同一indexに同一プレハブが残っていれば作り直さず`Setup`のみ呼び直す。

選択中ハイライトの管理は`EditMenu_ParentView`が一元的に行い、[`EditMenu_ChildView`](../クラス設計/EditMenu_ChildView.md)個々には持たせない(`UpdateSelection`、`EditMenu_ParentView.cs:39-48`)。差分更新で選択中の要素自体が消える可能性があるため、前回選択を差分追跡するのではなく毎回現在画面を総なめしてSpriteを切り替えている。

各画面の要素は`EditMenu_ChildView`を継承する具象View([`CharacterFrame_ChildView`](../クラス設計/CharacterFrame_ChildView.md)、[`MissionFrame_ChildView`](../クラス設計/MissionFrame_ChildView.md)等)が`Setup(IEditMenuElement)`で自分の型にダウンキャストし、表示を更新する。Setupの引数はDIではなく明示的な引数渡しで(`EditMenu_ParentView.cs:127`のコメント「2番の決定通り」)、要素の中身をコンストラクタ経由でなく都度差し替える設計。

## カーソル移動の仕組み
[`EditCursorSystem`](../クラス設計/EditCursorSystem.md)は`EditMenuManager.SetupData`(`CursorSetupData`: `MenuType`/`InitialIndex`/`MaxIndex`/`BackIndex`を持つ`readonly struct`、`EditCursorSystem.cs:158-171`)を購読し、画面が切り替わるたびに`OnMenuChanged`でカーソル状態をリセットする。

```c#
// EditCursorSystem.cs:149-156
void OnMenuChanged(CursorSetupData cursorSetupData)
{
    _cursorIndex.Value = cursorSetupData.InitialIndex;
    //遷移前後でInitialIndexの値が偶然同じだとReactivePropertyの通知が飛ばず選択表示が更新されないため、明示的に再通知する
    _cursorIndex.ForceNotify();
    SetMaxIndex(cursorSetupData.MaxIndex);
    _backIndex = cursorSetupData.BackIndex;
}
```

移動ロジックは`OnCursorMoved`(`EditCursorSystem.cs:49-83`)で`EditMenuType`ごとに分岐する。MissionSelect/DifficultySelect/EnemyInformationは左右1列、Homeは上下左右どちらでもindexを±1する単純な線形移動。CharacterSelectだけは`MoveCharacterSelectCursor`(`EditCursorSystem.cs:87-113`)で3列グリッドとして行・列を計算する専用ロジックを持つ。0番はBack要素(グリッド外の左端扱い)、1番以降を3列グリッドへ写像し、Left/Right/Up/Downで行列を跨ぐ移動可否を判定している。

Confirm(Fire)は`OnConfirmed`(`EditCursorSystem.cs:114-127`)で、現在の`EditMenuType`に対応する要素リストから`_cursorIndex`と一致する[`IEditMenuElement`](../クラス設計/IEditMenuElement.md)を探し、その`Confirmed()`を呼ぶだけ。`IEditMenuElement.Confirmed()`は各要素が内部で`Subject<TSelf>.OnNext(this)`するだけの薄いインターフェースで(`IEditMenuElement.cs:1-10`)、実際の遷移判断は`EditCursorSystem`ではなく`EditMenuManager`側の`OnXxxConfirmed`ハンドラが担う。カーソルシステムは「今どの要素が選ばれ確定したか」を伝えるだけで、遷移先を知らない。

Cancel(`OnCancel`、`EditCursorSystem.cs:136-148`)はスクロールモード中かどうかで挙動が変わる。スクロールモード中は`EditMenuManager.ExitScrollMode()`を呼んでフラグを戻すだけでカーソルは動かさず、それ以外は`_backIndex`へカーソルを飛ばす。両者を同一ハンドラ内で判定しているのは、別々に購読すると`EditMenuManager`側の状態変更が先に走った場合に読む値が食い違うためとコメントされている(`EditCursorSystem.cs:138-139`)。

画面の巻き戻し自体(Backでどこに戻るか)は`EditMenuManager`が`Stack<CursorSetupData>`(`_cache`)で管理する。深い画面に進むたびに`Backup()`で直前の`CursorSetupData`をPushし、Back要素のConfirmで`OnBack()`がPopして`_setupData`に戻す(`EditMenuManager.cs:132-136`)。

## 主要クラスの責務(補足)
- [`EditMenuManager`](../クラス設計/EditMenuManager.md)のコンストラクタ(`EditMenuManager.cs:12-33`)は、[`MissionDatabase`](../クラス設計/MissionDatabase.md)/[`CharacterDatabase`](../クラス設計/CharacterDatabase.md)のロード完了通知を購読して`InitializeMissionSelect`/`InitializeCharacterSelect`を起動する起点でもある。`InitializeDifficulty()`だけはデータベースに依存しない固定選択肢のため、コンストラクタから即時呼び出している。
- `Home`画面の要素生成(`InitializeHome`、`EditMenuManager.cs:216-253`)は、Back(0)→CharacterFrame×3(1〜3)→選択難易度に紐づく敵の数だけEnemyFrame→Submitという固定順でindexを振る。`selectedDifficulty`が見つからない場合は`Debug.LogError`のみでSubmit要素だけは必ず追加される(空編成を防ぐ保護ではなく、あくまでログ通知)。
- 敵データの遅延ロードは`OnDifficultySelectConfirmed`(`EditMenuManager.cs:202-213`)がトリガーで、`EditMemberManager.SetEnemiesAsync`を`Forget()`で発火した直後に(結果を待たず)`InitializeHome`を呼んでいる点に注意。テストコード側でも「テスト用のミッション名に対応するAddressablesラベルは実在しないため、InvalidKeyExceptionのログは想定内」と明記されている(`Assets/Tests/Edit/Model/Menu/EditMenuManager_test.cs:171-173`)。
- `CharacterSelect`画面の選択不可制御(`InitializeCharacterSelect`、`EditMenuManager.cs:290-319`)は、自分が今編集中のスロットが現在割り当てているキャラクターだけを除外し、それ以外の枚が既に選んでいるキャラクターを`_isAlreadySelected`としてグレーアウトする(`Character_ChildView.cs:25`で`Color.gray`表示)。確定時(`OnCharacterSelectConfirmed`、`EditMenuManager.cs:320-337`)、既に自分自身が選んでいたキャラクターを再選択すると割り当て解除(`null`セット)になるトグル式の仕様。

## Battleシーンへの遷移トリガー(Submit)
Submit要素のConfirmは`OnHomeConfirmed`内の`EditMenuElementType.Submit`ケースで処理される(`EditMenuManager.cs:278-282`)。

```c#
case EditMenuElementType.Submit:
    if(_editMemberManager.PlayerMembers.CurrentValue.Count == 0) return;
    _battleSetupData.Set(_editMemberManager.PlayerMembers.CurrentValue, _editMemberManager.EnemyMembers.CurrentValue);
    SceneManager.LoadSceneAsync(_currentMission.BattleSceneName, LoadSceneMode.Single);
break;
```

プレイヤー編成が0人の場合は何もせず早期returnし、Battleシーンには遷移しない(バリデーションはこの1行のみで、敵編成側の0人チェックは無い)。条件を満たすと[`BattleSetupData`](../クラス設計/BattleSetupData.md)(DIで注入されたSingleton、`Assets/Project/Scripts/Battle/BattleSetupData.cs`)へ`PlayerMembers`/`EnemyMembers`をそのままセットし、`_currentMission.BattleSceneName`(選択中`MissionDataAsset`が持つシーン名)を`SceneManager.LoadSceneAsync`で単一ロードする。Edit側の役割はここまでで、Battleシーン側での`BattleSetupData`の読み出しは別機能として扱う(詳細は[Edit→Battleシーン遷移仕組み](Edit→Battleシーン遷移仕組み.md)を参照)。

## 未実装として残っている部分
- `MissionManager`(挑戦可能ミッションのフィルタリング予定)は全行コメントアウトされたままで、DIにも登録されておらず未着手。
- Submitのバリデーションはプレイヤー0人チェックのみで、敵編成側の0人チェックは無い。

## テストで保証されている挙動
`EditMenuManager_test.cs`で各画面の`InitializeXxx`(要素リスト構築)・`OnXxxConfirmed`(遷移先決定・Backスタックの積み下ろし)・CharacterSelectの選択不可制御(グレーアウト/トグル解除)を検証済み。カーソル移動ロジック(`EditCursorSystem`)の3列グリッド計算やSubmit時のシーン遷移トリガー自体は、Unity API(`SceneManager`)に依存するためユニットテスト対象外。
