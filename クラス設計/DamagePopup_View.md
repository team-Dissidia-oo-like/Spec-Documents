---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/DamagePopup_View.cs
---

# DamagePopup_View

## 概要
- ダメージ数値ポップアップ1件分の表示だけを担当するChildView。`_textFormat`(`{0}`にダメージ数値が入るフォーマット文字列)でテキストを組み立ててセットし、`_playJumpAnimation`が有効ならDOTweenの`RectTransform.DOJumpAnchorPos`でその場に跳ねる演出を再生した後、一定時間(`_displaySeconds`)後に自壊(Destroy)する。文字色は赤固定。自壊直前に任意の`onDisappeared`コールバックを呼べる([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)。
- 単発ヒットごとの表示用(`DamagePopupHit.prefab`)と、終了時の合計ダメージ表示用(`DamagePopupTotal.prefab`)の2種類のプレハブから、同じこのスクリプトを使い回す。両者の違い(跳ねる演出の有無・表示文言)はコード分岐ではなく、プレハブごとのInspector設定(`_playJumpAnimation`/`_textFormat`)で表現する。合計ダメージ側は`_textFormat`に`"Total Damage\n<size=160%>{0}</size>"`(TMPのリッチテキスト)を設定し、ラベルより数字部分だけ大きく表示している。
- AbilityNameObject_Viewと違い、全体攻撃時は複数体が同時に画面上へ生成されうるため、インスタンス間の重複破棄・dedupe管理は行わず、各インスタンスが自分自身の表示秒数だけを管理する自己完結な設計にしている。
- シーケンス上は、DamagePopup_ParentViewがAbilityMotionState.OnHit/OnMotionFinishedを受けてInstantiateした直後にSetupを呼ぶことで表示が始まる部分を担う。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド
```csharp
public class DamagePopup_View : MonoBehaviour
{
    [SerializeField] TMP_Text _damageText; // ダメージ数値を表示するテキスト。文字色は赤固定でInspector側に設定しておく
    [SerializeField] string _textFormat = "{0}"; // 表示文言のフォーマット({0}にダメージ数値が入る)。合計ダメージ用プレハブでは"Total Damage\n<size=160%>{0}</size>"に設定
    [SerializeField] float _displaySeconds = 1.2f; // 表示し続ける秒数(経過後に自壊)
    [SerializeField] bool _playJumpAnimation = true; // DOJumpAnchorPosで跳ねる演出を再生するかどうか(合計ダメージ表示用プレハブではOFF)
    [SerializeField] float _jumpPower = 30f; // DOJumpAnchorPosで跳ねる高さ
    [SerializeField] float _jumpDuration = 0.3f; // DOJumpAnchorPosの再生時間(秒)
}
```

## 各メソッドの解説

### Setup
- `string.Format(_textFormat, damage)`でテキストをセットする。`_playJumpAnimation`が有効な場合、自身のRectTransformに対して現在のanchoredPositionを終点とした`RectTransform.DOJumpAnchorPos`(UI用の跳ねる演出。anchoredPosition基準でY軸のみ相対的にジャンプする)を1回再生し、`.SetLink(gameObject)`でGameObject破棄時にTweenを確実にKillする。最後に`DOVirtual.DelayedCall(_displaySeconds, ...)`で、`_displaySeconds`秒後に`onDisappeared`コールバックを呼んでから自壊(Destroy)する([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で、自壊直前に外部通知できるよう単純な`Destroy(gameObject, _displaySeconds)`から変更)。
- DamagePopup_ParentViewが、このプレハブをInstantiateした直後(1ヒットごと、またはOnMotionFinishedでの対象別合計表示のたびに)呼ぶ。
- 引数
  - damage: 表示すべきダメージ数値(AbilityHitTargetDamage.Damage)。ヒット単位なら1ヒット分、合計表示ならそのモーション全体で対象が受けた累積ダメージ
  - onDisappeared: 自壊直前(表示終了の瞬間)に呼ばれる省略可能なコールバック([#165](https://app.notion.com/p/3d65414bc8b781cba61aff2e71354c1d)で追加)。合計ダメージ表示側([TotalDamagePopupState](TotalDamagePopupState.md).NotifyDisappeared)が、他の演出(ターンアイコンの退場等)をこのポップアップが消えるまで待たせるために使う。単発ヒット用のポップアップでは渡されない(null)

`DamagePopup_View.cs:17-36`

## 設計判断の経緯
- 当初は`Transform.DOJump`(ワールド座標`transform.position`基準)を使っていたが、UI(Screen Space Overlay Canvas)のRectTransformに対して開始・終了座標が同一(その場で跳ねる)値を渡すと、内部の方向計算が破綻してNaN化し非表示になる不具合があった。UI要素向けの`RectTransform.DOJumpAnchorPos`(anchoredPosition基準)に切り替えて解消した。
- `_displaySeconds`を`_jumpDuration`より短く設定した場合など、GameObjectが破棄された後もDOTweenのTweenが残った既に破棄済みのRectTransformへアクセスしようとしてエラーになる問題があり、`.SetLink(gameObject)`(GameObject破棄時にTweenを確実にKillする)で解消した。
- 跳ねる演出の有無・表示文言をSetupの引数(コード分岐)ではなく、プレハブ単位のInspector設定にしたのは、単発ヒットと合計ダメージで見た目の作り込み(色・アニメーション・レイアウト)を将来的に個別に調整しやすくするため。

## 未実装として残っている部分
- クリティカルヒット時の演出差別化はスコープ外。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
