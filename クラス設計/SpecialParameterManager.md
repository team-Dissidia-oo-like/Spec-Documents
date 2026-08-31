---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/SpecialParameter/SpecialParameterManager.cs
---

# SpecialParameterManager

## 概要
戦闘中の全キャラクターについて、特殊パラメータ(例: ボルテージ)の現在値を`characterId`ごとに保持・管理するクラス(`SpecialParameterManager.cs:9-60`)。[StatusEffectManager](StatusEffectManager.md)と役割は対になるが、設計方針は明確に異なる。

冒頭コメントに明記されている通り(`SpecialParameterManager.cs:5-8`)、特殊パラメータは持続ターンで自動的に消えるバフ・デバフと異なり、明示的なリセット以外では消えない永続カウンタとして扱う。増減の条件(ターン経過なのか、特定アビリティ使用時なのかなど)はパラメータごとに異なるため、このクラス自体はいつ増減させるかのトリガーを持たず、`Increment`/`ResetAll`の呼び出しタイミングは各パラメータ固有の実装(呼び出し側)に委ねられている。

この設計は最初からこうだったわけではない。過去には本クラスが[TurnManager](TurnManager.md)に依存し、ターン経過に連動した減衰を持つバージョンが存在したが、パラメータごとに増減タイミングが異なるという実態に対してその汎用的な依存が不適切と判断され、[TurnManager](TurnManager.md)依存は削除された(コミット`c7a6dbd`)。結果として現在の`SpecialParameterManager`は[TurnManager](TurnManager.md)は元より[BattleMemberManager](BattleMemberManager.md)のような他Managerへの依存も一切持たない、フィールドは内部辞書のみの自己完結したクラスになっている。

## フィールド/プロパティ
- `_parametersByCharacterId : Dictionary<string, List<ActiveSpecialParameter>>` — `characterId`をキーにした[ActiveSpecialParameter](ActiveSpecialParameter.md)リストの辞書。唯一の内部状態。

## メソッド
- `Register(characterId, parameter)` — そのキャラクターがこの特殊パラメータを持つことを登録する(戦闘開始時などに呼ぶ想定)。同じ`SpecialParameterDataAsset`が既に登録済みなら何もしない(`SpecialParameterManager.cs:15-23`)。
- `GetValue(characterId, parameter) : int` — 登録済みなら現在値を、未登録なら`parameter.InitialValue`をフォールバックとして返す(`SpecialParameterManager.cs:25-29`)。未登録でも例外を投げない緩い作りになっている。
- `Increment(characterId, parameter, amount = 1)` — 現在値を`amount`分増減し、`Math.Clamp(value, 0, parameter.MaxValue)`で0〜`MaxValue`の範囲にクランプする(`SpecialParameterManager.cs:32-40`)。未登録の場合は何もしない(登録前提のAPI)。
- `ResetAll(characterId)` — そのキャラクターが持つ全ての特殊パラメータの値を、それぞれの`Asset.InitialValue`へ戻す(`SpecialParameterManager.cs:43-49`)。コメントに「戦闘不能になった際に…呼び出し元は未実装」と明記されている通り(`SpecialParameterManager.cs:42`)、実装時点でプロダクションコードからの呼び出し箇所は無く、`Assets/Tests/Battle/Models/System/SpecialParameter/SpecialParameterManager_Test.cs`のテストコードからのみ呼ばれている。キャラクターKO時に呼ぶ想定で用意されているが、その配線自体は本ドキュメント執筆時点でまだ行われていない。

## 協働クラス
- [SpecialParameterDataAsset](SpecialParameterDataAsset.md) — マスターデータ。
- [ActiveSpecialParameter](ActiveSpecialParameter.md) — 保持するランタイム状態。
- [AbilityContext](AbilityContext.md) — `GetSelfSpecialParameterValue`経由で`GetValue`を呼び出す主な利用側。
