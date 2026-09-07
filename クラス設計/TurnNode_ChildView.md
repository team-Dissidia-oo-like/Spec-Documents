---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/TurnNode_ChildView.cs
---

# TurnNode_ChildView

## 概要
ターン順ストリップの1ノードとして、[TurnNode](TurnNode.md)が持つ行動キャラクター(`Actor`)の陣営(`Team`)とパーティ内の並び順(`PartyIndex`)から算出したアイコンを表示する。プレイヤーの場合のみ、そのキャラクター固有のアイコン(`actor.Icon`)を別枠(`_playerIconImage`)にも表示する。

アイコンは`CharacterStatus.Icon`ではなく、陣営(Team)とパーティ内の並び順(PartyIndex)に応じてここで用意した6種のSpriteから出し分ける。敵側は`EnemyStatus_ChildView`で定義するアルファベットID(A/B/C)の画像(Enemy_A/B/C.png)と同じ素材を参照する。

[Turn_ParentView](Turn_ParentView.md)から操作される`RectTransform`参照を公開し、表示中の全Image(自身+プレイヤーアイコン)のフェードアウトを外部から渡されたDOTweenの`Sequence`に合流させる手段(`JoinFadeOut`)を提供する。ターン進行システムが算出した行動順(`UpcomingTurns`)の1件分を、実際に画面へ描画する末端のViewを担う。

担当キャラ(`Actor`)の`CurrentHp`を直接購読し、0になった瞬間に`ActorDied`イベントを発火する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。これは`UpcomingTurns`自体の更新(EndTurn時にのみ発生する、キューの詰め直し)とは独立しており、[Turn_ParentView](Turn_ParentView.md)がターン消化時と同じ拡大+フェードアウトを即座に再生するために使う。実際のノード除去・詰め直しは[Turn_ParentView](Turn_ParentView.md)側が担う。

## フィールド/プロパティ
- `_iconImage : Image` — 陣営・並び順から算出したアイコンの表示先。
- `_player1Icon`/`_player2Icon`/`_player3Icon : Sprite` — プレイヤー側の並び順ごとのアイコン。
- `_enemyAIcon`/`_enemyBIcon`/`_enemyCIcon : Sprite` — 敵側の並び順ごとのアイコン。
- `_playerIconImage : Image` — プレイヤーの場合のみ表示する、そのキャラクター固有の`DataAsset.Icon`表示先(敵の場合は非表示)。
- `_rootImage : Image` — このオブジェクト自体に付いているImage(背景枠など)。フェードアウト時のみ触るためInspectorには出さず、`Awake`で`GetComponent<Image>()`によりキャッシュする。
- `_currentHpSubscription : IDisposable` — `Setup`のたびに購読し直す、担当キャラの`CurrentHp`購読([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加。インスタンスが詰め直しのたびに別キャラを担当するため)。
- `ActorDied : event Action` — 担当キャラのCurrentHpが0になった瞬間に発火する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。[Turn_ParentView](Turn_ParentView.md)がCreateNode時に1回だけ購読する。
- `RectTransform : RectTransform`(読み取り専用) — 自身の`transform`を`RectTransform`にキャストして返す。

## 各メソッドの解説

### Awake
- 自身にアタッチされているImageコンポーネント(背景枠など)を`_rootImage`としてキャッシュする。
- Unityのライフサイクルにより、このコンポーネントが生成された直後に自動的に1回呼ばれる。
- 引数
  - なし

### Setup
- `TurnNode.Actor`の陣営・並び順に応じたアイコンを`_iconImage`に設定する。Actorがプレイヤーの場合のみ`_playerIconImage`を表示して`actor.Icon`を設定し、敵の場合は非表示にする。あわせて前回の`_currentHpSubscription`を破棄し、`ResetVisualState`でスケール・不透明度を初期状態へ戻したうえで、新しいActorの`CurrentHp`を購読し直し0になった時点で`ActorDied`を発火するようにする([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加)。
- [Turn_ParentView](Turn_ParentView.md)の`SpawnInitial`(初期表示時)、`ShiftRemainingAndSpawnNewest`(シフト演出で既存ノードの中身を最新の`TurnNode`へ更新する際)から呼ばれる。
- 引数
  - node: 表示すべき1件分の行動順情報(`Actor`(`CharacterStatus`)を保持する[TurnNode](TurnNode.md))。

### ResetVisualState — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
- private。`RectTransform.localScale`を`Vector3.one`に、`_iconImage`/`_rootImage`/`_playerIconImage`の不透明度を1に戻す。このインスタンスは詰め直しのたびに別キャラ担当として使い回されるため、前の担当キャラの退場アニメーション(拡大+フェードアウト)が残っていた場合に備えてリセットする。
- Setupの冒頭から呼ばれる。
- 引数
  - なし

### OnDestroy — [#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0)で追加
- `_currentHpSubscription`を破棄する。
- Unityのライフサイクルにより、このコンポーネントが破棄される直前に自動的に1回呼ばれる([Turn_ParentView](Turn_ParentView.md)がGameObjectをDestroyするタイミング)。
- 引数
  - なし

### JoinFadeOut
- `_iconImage`・`_rootImage`、プレイヤーの場合は`_playerIconImage`も含めた表示中の全Imageのフェードアウト(`DOFade(0f, duration)`)を、渡された`sequence`に`Join`で合流させる。
- [Turn_ParentView](Turn_ParentView.md)の`ShiftNodes`から、先頭ノード(消化されたターン)の退場アニメーションを組み立てる際に1回呼ばれる。
- 引数
  - sequence: [Turn_ParentView](Turn_ParentView.md)側で生成されたDOTweenの`Sequence`(ノードの拡大アニメーションと合流させる対象)。
  - duration: フェードアウトにかける秒数([Turn_ParentView](Turn_ParentView.md)の`_exitDuration`)。

### ResolveIcon
- `CharacterStatus`の`Team`(Player/Enemy)と`PartyIndex`から、あらかじめ用意した6種(プレイヤー3種+敵3種)のSpriteのいずれかを選ぶprivateなヘルパー。
- `Setup`内で、`_iconImage`に設定するSpriteを決定する際に1回呼ばれる。
- 引数
  - actor: `TurnNode.Actor`(表示対象の`CharacterStatus`)。

## 協働クラス
- [TurnNode](TurnNode.md) — `Setup`で受け取るデータの型。
- [Turn_ParentView](Turn_ParentView.md) — このインスタンスを生成・`Setup`/`JoinFadeOut`呼び出しする側。`ActorDied`の購読先でもある。
- [CharacterStatus](CharacterStatus.md) — `Team`/`PartyIndex`/`Icon`の参照元。`CurrentHp`を購読し戦闘不能を検知する([#106](https://app.notion.com/p/3c85414bc8b7818aabf3cf267d53c0e0))。
- [CharacterTeam](CharacterTeam.md) — アイコン出し分けの判定に使う陣営enum。
