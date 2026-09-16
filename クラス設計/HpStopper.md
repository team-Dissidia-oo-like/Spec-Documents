---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Gimmick/HpStopper.cs
---

# HpStopper

## 概要
敵ギミック「HPストッパー」のランタイム状態を保持するプレーンC#クラス。停止HP値・解除条件アセット・解除済みかどうかの3点だけを持つ小さなクラスで、[CharacterStatus](CharacterStatus.md)が`HpStopper`プロパティとして1体につき1つ保持する([機能: 敵ギミック(HPストッパー)](../機能/敵ギミック(HPストッパー).md)参照)。

[BattleMemberManager](BattleMemberManager.md).`BuildCharacters`が[HpStopperSetting](HpStopperSetting.md)から生成し、以降は戦闘中ずっと同じインスタンスが使われる。ストッパーを持たないキャラクターでは[CharacterStatus](CharacterStatus.md).`HpStopper`がnullのままになるため、このクラスが存在すること自体が「ストッパーを持つ」ことを表す。

「クランプに使う下限値を返すだけ」と「解除条件を評価して解除する」という2つの役割に限定してあり、HPの読み書き自体は[CharacterStatus](CharacterStatus.md)側に残している。

## フィールド/プロパティ
- `StopHp : int` — コンストラクタでのみ設定される、ストッパー発動中のHP下限値。
- `_releaseCondition : HpStopperReleaseCondition` — コンストラクタで受け取る解除条件アセット。
- `IsReleased : bool`(privateセッター) — 解除済みかどうか。`TryRelease`でのみ`true`になり、一度`true`になったら二度と`false`に戻らない(解除されたストッパーの再発動は行わない仕様)。

## 各メソッドの解説
### TryRelease(owner, statusEffectManager)
- `IsReleased`が既に`true`なら何もせず`false`を返す。未解除なら`_releaseCondition.ShouldRelease(owner, statusEffectManager)`を評価し、`true`だった場合に`IsReleased`を`true`にして`true`を返す。
- 戻り値は「この呼び出しで解除されたか(解除された瞬間か)」を表す。解除済みかどうかそのものは`IsReleased`で参照する。
- [HpStopperManager](HpStopperManager.md)が解除判定タイミングごとに呼ぶ。同じ状態で何度呼ばれても結果が変わらない冪等な操作として設計しており、評価タイミングを増やしても副作用が積み上がらない。
- 引数
  - `owner : CharacterStatus`: このストッパーを持っているキャラクター。解除条件へそのまま引き渡す。
  - `statusEffectManager : StatusEffectManager`: 解除条件へそのまま引き渡す既存Model。

### GetHpFloor()
- 未解除なら`StopHp`、解除済みなら`0`を返す。[CharacterStatus](CharacterStatus.md).`ApplyDamage`がHPのクランプ下限として使う。
- 解除済みの場合に`0`を返すことで、[CharacterStatus](CharacterStatus.md)側は「ストッパーが無い/解除済み/発動中」を区別せず一律に下限値としてだけ扱えばよくなり、`ApplyDamage`の分岐が増えない。

## 用途
- [CharacterStatus](CharacterStatus.md).`ApplyDamage`が`GetHpFloor()`を呼び、HP反映時のクランプ下限に使う。
- [HpStopperManager](HpStopperManager.md)が、アビリティのモーション要求時と各キャラクターの手番終了時に`TryRelease`を呼ぶ。

## 協働クラス
- [CharacterStatus](CharacterStatus.md) — このクラスを保持し、`GetHpFloor()`をHPクランプに使う側。
- [HpStopperReleaseCondition](HpStopperReleaseCondition.md) — 保持している解除条件アセット。`TryRelease`から`ShouldRelease`を呼ぶ。
- [HpStopperManager](HpStopperManager.md) — `TryRelease`の呼び出し元。
- [BattleMemberManager](BattleMemberManager.md) — [HpStopperSetting](HpStopperSetting.md)からこのインスタンスを生成する側。
