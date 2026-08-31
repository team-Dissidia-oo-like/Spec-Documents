---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/SpecialParameter/ActiveSpecialParameter.cs
---

# ActiveSpecialParameter

## 概要
「あるキャラクターが実際に持つ特殊パラメータ1件」のランタイム状態を表す最小のエンティティ(`ActiveSpecialParameter.cs:1-11`)。[ActiveStatusEffect](ActiveStatusEffect.md)がバフ・デバフの実体であるのと対になる、特殊パラメータ側の実体。

## フィールド/プロパティ
- `Asset : SpecialParameterDataAsset` — 元になったマスターデータへの参照。`get`のみ。
- `Value : int` — 現在値。コンストラクタで`Asset.InitialValue`から初期化され(`ActiveSpecialParameter.cs:6`)、[SpecialParameterManager](SpecialParameterManager.md)が`Increment`/`ResetAll`で`set`により更新する。

[ActiveStatusEffect](ActiveStatusEffect.md)と異なり`RemainingTurns`のようなターン管理用フィールドは持たない。特殊パラメータはターン経過で自動的に減衰しない永続カウンタとして設計されているため([SpecialParameterManager](SpecialParameterManager.md)参照)。

## 協働クラス
- [SpecialParameterDataAsset](SpecialParameterDataAsset.md) — `Asset`として保持するマスターデータ。
- [SpecialParameterManager](SpecialParameterManager.md) — 唯一の生成・更新元。
