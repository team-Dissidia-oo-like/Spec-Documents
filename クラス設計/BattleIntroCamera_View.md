---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/BattleIntroCamera_View.cs
---

# BattleIntroCamera_View

## 概要
- 戦闘開始演出のうち、敵出現に合わせたカメラワーク(揺れを伴うズームイン・ズーム後の引き・既定位置への復帰)を担当するMonoBehaviour。Battleシーンの`Main Camera`にアタッチする。
- `Awake`で自身の`Transform.position`/`rotation`を既定値として保持しておき、`ReturnToDefaultAsync`でその値へ戻す。既定位置はシーン上に配置された初期カメラ位置がそのまま使われる想定で、専用のフィールドとしては公開しない。
- ズームの揺れ(シェイク)はDOTweenの`Sequence`で、目標位置への移動と揺れオフセットを重ね合わせて表現する。具体的な演出パラメータ(揺れの強さ・イージング等)はSerializeFieldとして公開し、Inspector上でのチューニングに任せる。

## フィールド/プロパティ
- `_zoomOffset : Vector3` — ズーム完了時のカメラ位置を、敵0番目のワールド座標からのオフセットとして指定する
- `_zoomDuration : float` — ズームインにかける秒数(既定3秒程度を想定)
- `_shakeStrength : float` — ズーム中の揺れの強さ
- `_pullBackOffset : Vector3` — `PullBackAsync`でズーム位置から引く量(ローカル/ワールドいずれかは実装時に確定)
- `_pullBackDuration : float` — 引きにかける秒数
- `_returnDuration : float` — 既定位置への復帰にかける秒数

## 各メソッドの解説

### ZoomToEnemyAsync
- 現在位置から、`enemyWorldPosition + _zoomOffset`へ`_zoomDuration`秒かけて移動しつつ、`_shakeStrength`で揺れを重ねる。完了したらUniTaskを返す。
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md).PlayEnemyEntryAsyncの最初に、敵をInstantiateする前に呼ばれる。
- 引数
  - enemyWorldPosition: ズーム対象とする敵0番目のワールド座標

### PullBackAsync
- 現在位置(ズーム完了位置)から`_pullBackOffset`分引いた位置へ`_pullBackDuration`秒かけて移動する。
- FieldCharacter_ParentView.PlayEnemyEntryAsyncから、敵のInstantiate直後に呼ばれる。
- 引数
  - なし

### ReturnToDefaultAsync
- `Awake`で保持した既定位置/回転へ`_returnDuration`秒かけて戻る。
- FieldCharacter_ParentView.PlayEnemyEntryAsyncの最後、敵全員の咆哮モーション再生完了後に呼ばれる。
- 引数
  - なし

## 用途
`BattleLifetimeScope`がシーン上の`Main Camera`インスタンスをDIコンテナに登録し(`RegisterComponentInHierarchy<BattleIntroCamera_View>()`)、[FieldCharacter_ParentView](FieldCharacter_ParentView.md).Constructへコンストラクタインジェクションされる。`FieldCharacter_ParentView`が生成されるbattle-1シーンにのみ配置が必要(mission1-battle.unityは対象GameObjectが存在しないため対象外)。

## 協働クラス
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — 各メソッドの唯一の呼び出し元
