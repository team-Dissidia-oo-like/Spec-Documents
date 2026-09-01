---
tags: [Battle, Model, 派生インターフェース]
defined_file: Assets/Project/Scripts/Battle/Models/System/Contracts/AbilityContext.cs
---

# AbilityContext

## 概要
`IAbilityContext`インターフェース(このクラス以外に実装クラスは無く、専用のクラス設計ドキュメントは作成していない。役割はこのドキュメント内で説明する)の唯一の実装。[StatusEffectManager](StatusEffectManager.md)/[SpecialParameterManager](SpecialParameterManager.md)が保持するランタイム状態から、アビリティの効果量計算用に必要な情報だけを切り出して[AbilityDataAsset](AbilityDataAsset.md).`CalculatePower`/`CalculateAttackCount`へ渡すためのアダプタクラス(`AbilityContext.cs:23-56`のコメント・実装)。

```csharp
public interface IAbilityContext
{
    ICharacterBuffState Self { get; }
    IReadOnlyList<ICharacterBuffState> Allies { get; }
    IReadOnlyList<ICharacterBuffState> Enemies { get; }
    int GetSelfSpecialParameterValue(SpecialParameterDataAsset parameter);
    int GetSelfCurrentHp();
}
```
(`AbilityContext.cs:4-11`)

`ICharacterBuffState`(こちらも同ファイル内で定義されるインターフェース、実装は[CharacterBuffState](CharacterBuffState.md))は`HasBuff`/`HasDebuff`/`BuffCount`/`DebuffCount`/`CountBuffsByCategory`/`CountDebuffsByCategory`を持つ読み取り専用ビュー(詳細は[CharacterBuffState](CharacterBuffState.md)参照)。

## 設計の経緯(YAGNI→復活)
このクラスにはコード上明示された経緯があり、git履歴で確認できる:

1. (#84) `IAbilityContext`等の契約(インターフェース)のみを追加。
2. (#90) `IAbilityContext`の実構築クラスとして具象`AbilityContext`を追加。
3. (#90, 同チケット内) その具象`AbilityContext`をレビューで削除。当時はまだ「味方のバフ状態を実際に読む必要のあるアビリティデータが存在しない」段階であり、YAGNI(使われない抽象を先回りして作らない)判断で一旦インターフェースだけを残した。
4. (#87) [AbilityExecutor](AbilityExecutor.md)(実際のアビリティ実行エンジン、No.94)の実装に伴い、`IAbilityContext`に特殊パラメータ参照(`GetSelfSpecialParameterValue`)を追加した上で具象`AbilityContext`を復活させた。実際に必要になったタイミングで再作成された形。
5. (#93) `CharacterStatus`にHPが追加され、`GetSelfCurrentHp`で自身のHPを参照可能に。
6. (#102) `CharacterStatus.CurrentHp`が`ReactiveProperty`化されたのに伴い`GetSelfCurrentHp`の実装も追従。

## コンストラクタ・フィールド/プロパティ
```csharp
public AbilityContext(
    CharacterStatus self,
    IReadOnlyList<CharacterStatus> characters,
    StatusEffectManager statusEffectManager,
    SpecialParameterManager specialParameterManager)
```
(`AbilityContext.cs:26-30`)

- `_self : CharacterStatus` — アビリティ使用者本人。
- `_specialParameterManager : SpecialParameterManager` — `GetSelfSpecialParameterValue`の実装で使う。
- `Self : ICharacterBuffState` — `statusEffectManager.GetBuffState(self.Id)`で構築([StatusEffectManager](StatusEffectManager.md)参照)。
- `Allies : IReadOnlyList<ICharacterBuffState>` — `characters`のうち`Team`が`self`と同じかつ`self`自身を除いたキャラそれぞれの`GetBuffState`結果のリスト。
- `Enemies : IReadOnlyList<ICharacterBuffState>` — `characters`のうち`Team`が`self`と異なるキャラそれぞれの`GetBuffState`結果のリスト。
- `GetSelfSpecialParameterValue(parameter) : int` — `_specialParameterManager.GetValue(_self.Id, parameter)`への委譲(`AbilityContext.cs:52-53`)。
- `GetSelfCurrentHp() : int` — `_self.CurrentHp.CurrentValue`(`AbilityContext.cs:55`)。

コンストラクタ実行時点で`Self`/`Allies`/`Enemies`はすべて構築済みのスナップショットとなる(以後キャラの状態が変化しても再構築はされない、都度[AbilityExecutor](AbilityExecutor.md)が新規`AbilityContext`をnewする設計)。

## 協働クラス
- [StatusEffectManager](StatusEffectManager.md) — `GetBuffState`で`Self`/`Allies`/`Enemies`を構築する参照元。
- [SpecialParameterManager](SpecialParameterManager.md) — `GetSelfSpecialParameterValue`の委譲先。
- [CharacterBuffState](CharacterBuffState.md) — `ICharacterBuffState`の実体。
- [AbilityDataAsset](AbilityDataAsset.md) — `CalculatePower`/`CalculateAttackCount`の引数としてこのインスタンス(を`IAbilityContext`として)を受け取る。
- [AbilityExecutor](AbilityExecutor.md) — 唯一の生成元。
