---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/EntryMotion_ChildView.cs
---

# EntryMotion_ChildView

## 概要
- 戦闘開始演出における入場モーション(味方のジャンプ入場)・咆哮モーション(敵)の再生を担当するView。AbilityMotion_ChildViewと同様、キャラクタープレハブのAnimatorと同一GameObject(ルート直下の`Model`相当の子オブジェクト。`character`なら`Model`、`lion`なら`lion_obj`)にアタッチする。
- 演出全体の進行タイミングはTimeline(`BattleIntroDirector`)が持つため、このクラスは**指定されたStateを再生するだけ**を担当し、再生完了を待つ手段は提供しない。AnimationEventと`UniTaskCompletionSource`で完了を待つ構成は採らない。Timelineが尺を持つなら待つ必要が無く、クリップにAnimationEventを仕込み忘れると演出全体が永久にハングするという脆さを抱えることになるため。
- 再生するステート名は`JumpIn`/`Roar`に固定し、`Animator.StringToHash`の結果を静的フィールドにキャッシュしている。「`Roar`という役割名に、その敵固有のクリップを割り当てる」という前提のため、クリップ名はステート名と一致しなくてよい(例: lionは`entry_action`クリップを`Roar`ステートに割り当てている)。
- 座標移動はこのクラスでは行わない。味方の入場移動は[FieldCharacter_ParentView](FieldCharacter_ParentView.md)がキャラクターの**ルートTransform**に対してDOTweenで行う。このクラスが乗っているのは子のModelオブジェクトであり、ここで移動するとルートとの座標がずれてしまうため。

## 各メソッドの解説

### Awake
- `GetComponent<Animator>()`で同一GameObjectのAnimatorをキャッシュする。
- Unityがコンポーネントのロード時に呼ぶ。EditModeテストでは`AddComponent`しても呼ばれないため、テスト側ではリフレクションでAnimator参照を注入している。
- 引数
  - なし

### PlayJumpIn
- public。`JumpIn`ステートを再生する(`EntryMotion_ChildView.cs:23-27`)。戻り値を持たず、完了も待たない。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)`.OnAllyEntrySignal`(Timeline上の`AllyEntry`シグナル)から、各味方の移動Tween開始と同時に呼ばれる。
- 引数
  - なし

### PlayRoar
- public。`Roar`ステートを再生する(`EntryMotion_ChildView.cs:29-33`)。戻り値を持たず、完了も待たない。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)`.OnEnemyRoarSignal`(Timeline上の`EnemyRoar`シグナル)から、生成済みの敵全員に対して呼ばれる。
- 引数
  - なし

### Play
- private。`_animator.HasState(0, stateHash)`で対象ステートの存在を確認し、無ければ何もせずreturnする。あれば`_animator.Play(stateHash)`で再生する(`EntryMotion_ChildView.cs:35-40`)。
- `PlayJumpIn`/`PlayRoar`の共通処理。
- `HasState`で存在確認しているのは、AnimationClipがまだ用意されていない敵(例: `Roar`ステートを持たない`bat.controller`)に対して呼ばれても安全に素通りさせるため。レイヤー0(Base Layer)固定で引くため、ステートをBase Layer以外に置くとログも出さずスキップされる点に注意する。
- 引数
  - stateHash: 再生するステート名の`Animator.StringToHash`値

## 用途
[FieldCharacter_ParentView](FieldCharacter_ParentView.md)が味方/敵のルートTransformから`GetComponentInChildren<EntryMotion_ChildView>()`で解決して呼び出す(AbilityMotion_ChildViewと同じ解決方法)。

## 協働クラス
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — 各メソッドの唯一の呼び出し元。入場時の座標移動側も担当する
- AbilityMotion_ChildView — 同じGameObjectに同居する、アビリティモーション再生担当のView
