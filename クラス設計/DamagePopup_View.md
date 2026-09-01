---
tags: [Battle, View]
defined_file: Assets/Project/Scripts/Battle/Views/ChildViews/DamagePopup_View.cs
---

# DamagePopup_View

## 概要
- ダメージ数値ポップアップ1件分の表示だけを担当するChildView。TMP_Textにダメージ数値をセットし、DOTweenのDOJumpでその場に跳ねる演出を再生した後、一定時間(`_displaySeconds`)後に自壊(Destroy)する。文字色は赤固定。
- AbilityNameObject_Viewと違い、全体攻撃時は複数体が同時に画面上へ生成されうるため、インスタンス間の重複破棄・dedupe管理は行わず、各インスタンスが自分自身の表示秒数だけを管理する自己完結な設計にしている。
- シーケンス上は、DamagePopup_ParentViewがAbilityMotionState.OnHit/OnMotionFinishedを受けてInstantiateした直後にSetupを呼ぶことで表示が始まる部分を担う。詳細は[アビリティモーション再生とダメージ表示](../機能/アビリティモーション再生とダメージ表示.md)参照。

## フィールド
```csharp
public class DamagePopup_View : MonoBehaviour
{
    [SerializeField] TMP_Text _damageText; // ダメージ数値を表示するテキスト。文字色は赤固定でInspector側に設定しておく
    [SerializeField] float _displaySeconds = 1.2f; // 表示し続ける秒数(経過後に自壊)
    [SerializeField] float _jumpPower = 30f; // DOJumpで跳ねる高さ
    [SerializeField] float _jumpDuration = 0.3f; // DOJumpの再生時間(秒)
}
```

## 各メソッドの解説

### Setup
- ダメージ数値をテキストにセットし、自身のRectTransformに対して現在位置を終点としたDOJump(`transform.DOJump(transform.localPosition, _jumpPower, 1, _jumpDuration)`)を1回再生してその場で跳ねる演出を出す。`_displaySeconds`秒後に`Destroy(gameObject, _displaySeconds)`で自壊を予約するpublicメソッド。
- DamagePopup_ParentViewが、このプレハブをInstantiateした直後(1ヒットごと、またはOnMotionFinishedでの対象別合計表示のたびに)呼ぶ。
- 引数
  - damage: 表示すべきダメージ数値(AbilityHitTargetDamage.Damage)。ヒット単位なら1ヒット分、合計表示ならそのモーション全体で対象が受けた累積ダメージ

## 未実装として残っている部分
- 上記の設計は未実装。実装完了後、実際のコード(ファイル:行番号)に合わせて更新する。
- クリティカルヒット時の演出差別化はスコープ外。

## テストで保証されている挙動
- View層かつユニットテスト対象外のため、この節は省略する。
