---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/EntryMotion_ChildView.cs
---

# EntryMotion_ChildView

## 概要
- 戦闘開始演出における入場モーション(味方のジャンプ入場)・咆哮モーション(敵)の再生を担当するView。[AbilityMotion_ChildView](AbilityMotion_ChildView.md)と同様、`PlayerCube.prefab`/`EnemyCube.prefab`の`Model`子オブジェクト(Animatorと同一GameObject)にアタッチする。
- ジャンプ入場・咆哮いずれのAnimationClipも本チケット([No.107](https://app.notion.com/p/3cb5414bc8b781c1b043df69c4c2eeb6))の時点では未作成(Blenderで別途ユーザーが作成予定)。そのため本クラスはAnimatorのState名を`Play`する呼び出し口のみを提供し、Stateが未設定の間は再生されない(またはAnimatorの警告が出る)ことを許容する設計になっている。

## 各メソッドの解説

### PlayJumpIn
- `_animator.Play("JumpIn")`を呼ぶだけで、完了を待たない(戻り値なし)。味方の移動そのものは[FieldCharacter_ParentView](FieldCharacter_ParentView.md)側のDOTweenが担うため、このモーションは見た目を添えるだけで完了判定には関与しない。
- FieldCharacter_ParentView.PlayAllyEntryAsyncから、各味方の移動Tween開始と同時に呼ばれる。
- 引数
  - なし

### PlayRoarAsync
- `_animator.Play("Roar")`を呼び、`OnRoarEnd`が呼ばれるまで待つUniTaskを返す(内部で`UniTaskCompletionSource`を保持する)。
- FieldCharacter_ParentView.PlayEnemyEntryAsyncから、敵全員の再生完了をUniTask.WhenAllで待つために呼ばれる。
- 引数
  - なし

### OnRoarEnd
- AnimationEventから呼ぶ(引数なし、再生終了時に1回)。`PlayRoarAsync`が返したUniTaskの完了を確定させる。
- 咆哮モーションのAnimationClip上に配置するAnimationEventから呼ばれる(クリップ自体は未作成のため、A8のEditor作業手順で追加を伝達する)。
- 引数
  - なし

## 用途
[FieldCharacter_ParentView](FieldCharacter_ParentView.md)が味方/敵のTransformから`GetComponentInChildren<EntryMotion_ChildView>()`で解決して呼び出す([AbilityMotion_ChildView](AbilityMotion_ChildView.md)と同じ解決方法)。

## 協働クラス
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — 各メソッドの唯一の呼び出し元
