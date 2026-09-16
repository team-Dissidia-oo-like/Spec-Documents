---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/HpStopperReleaseNotice_View.cs
---

# HpStopperReleaseNotice_View

## 概要
HPストッパー解除時の通知メッセージを表示するプレハブ(`HpStopperReleaseNoticeObject`)に貼るView([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。[FieldCharacter_ParentView](FieldCharacter_ParentView.md)が解除通知のたびにInstantiateし、`Setup`でメッセージを設定してから一定時間後に破棄する。

プレハブはアビリティ名ポップアップ(`AbilityNameObject`)と同じ構成で、貼り付けるスクリプトだけ`AbilityNameObject_View`からこのクラスに差し替えたもの。表示位置も同じ`_abilityNameAnchoredPosition`を使う。

役割・構造が`AbilityNameObject_View`とほぼ同一でありながら別クラスにしているのは、両者が表示する内容(アビリティ名 / ギミック解除メッセージ)の意味が異なり、今後それぞれ独自の演出(色・アニメーション・効果音など)を持ちうるため。共通化は必要になった時点で検討する。

## フィールド/プロパティ
- `_messageText : TMP_Text` — メッセージを流し込む先のテキスト。Inspectorで割り当てる。

## 各メソッドの解説
### Setup(message)
- `_messageText.text`に`message`を設定する。[FieldCharacter_ParentView](FieldCharacter_ParentView.md)がInstantiate直後に呼ぶ。
- `message`の内容は[EnemyDataAsset](EnemyDataAsset.md).`HpStopper.ReleaseMessage`([HpStopperSetting](HpStopperSetting.md))に敵ごとに設定された文字列で、[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md)経由で運ばれてくる。
- 引数
  - `message : string`: 表示するメッセージ。

## 用途
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md)が[HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md).`OnNoticeRequested`を購読して生成し、`_stopperReleaseNoticeSeconds`秒後に破棄する。

## 協働クラス
- [FieldCharacter_ParentView](FieldCharacter_ParentView.md) — このViewを持つプレハブの生成・破棄を行う親View。
- [HpStopperReleaseNoticeState](HpStopperReleaseNoticeState.md) — 表示要求の発生元。
- `AbilityNameObject_View` — 同じ位置・同じ構成のプレハブを使う、アビリティ名表示側の対になるView。
