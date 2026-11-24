# 敵ギミック（土台）

## 関連ページ
- [HPストッパー](HPストッパー.md) — 現在ある唯一のギミック
- [HPストッパーの解除条件](HPストッパーの解除条件.md) — HPストッパーの段を解除する条件の種類
- [設計判断: 敵ギミック（土台）](../../../設計判断/敵ギミック/README.md) — 土台側の判断（3件）
- [設計判断: 横断](../../../設計判断/横断.md) — 共通処理になっていないのに同じことを繰り返している判断
- [目次](../../../README.md) — ドキュメント全体の目次
- コード: `Battle/Models/System/Gimmick/`, `MasterSO/Gimmick/`

## 概要
敵個体に設定して「倒し方に条件をつける」仕掛けの置き場所。
`EnemyDataAsset` に設定を持たせ、戦闘中に条件を判定して、結果をメッセージでプレイヤーへ伝える。

| ギミック | 状態 |
|---|---|
| [HPストッパー](HPストッパー.md) | 実装済み。持っている敵と段の設定は[ゲームデータ](../../../ゲームデータ/README.md)の敵のページ |

## 現状: 共通の土台はまだ無い

**重要。** `System/Gimmick/` と `MasterSO/Gimmick/` のファイルは**すべて `HpStopper*` という名前**で、`IGimmick` のような抽象も、ギミック種別をまとめて扱う管理クラスも存在しない。

```
Battle/Models/System/Gimmick/     MasterSO/Gimmick/
  HpStopper.cs                      HpStopperSetting.cs
  HpStopperAttackInfo.cs            HpStopperReleaseCondition.cs
  HpStopperManager.cs               AttackAttributeReleaseCondition.cs
  HpStopperReleaseNoticeState.cs    AttributeExclusionReleaseCondition.cs
```

つまり現時点の「敵ギミック」は実質HPストッパー専用のコードであり、**2つ目のギミックを追加するときに共通化作業が発生する。** そのとき何を引き上げるかは下記。

## 2つ目を追加するとき引き上げる候補

[D-001](../../../設計判断/敵ギミック/README.md)が「敵ごとに変わるのは条件・段数・メッセージだけ」という方針を立てているが、その「共通側」はHPストッパー専用に書かれている。ギミック種別をまたいで流用できるのは次の3つ。

- **通知演出の仕組み。** メッセージを4.5秒表示し、その間ターン進行を止め、複数件なら1秒間隔で1件ずつ出し、合計ダメージポップアップが消えてから始める——この流れはギミック種別に依存しない。`HpStopperReleaseNoticeState` / `HpStopperReleaseNotice_View` から `HpStopper` の語を外せばそのまま使える。
- **条件を抽象ScriptableObject + 派生クラスで表現する形**（[横断 D-012](../../../設計判断/横断.md)）。`HpStopperReleaseCondition` と同じ作りで別ギミックの条件も書ける。
- **`EnemyDataAsset` への設定の持たせ方。** `List<設定クラス>` を並べ、並び順が段の順になる。

逆に引き上げられないのは、HPのクランプ・発動/解除の2段階状態遷移・HPバー上の区切り線といった**HPという数値に依存した部分**。これらは[HPストッパー](HPストッパー.md)側に閉じている。

## 共通の気をつける点
どのギミック設定でも踏むもの。

- **「その段は無し」は、条件アセットの配列が空（null要素しか無い場合も含む）かどうかで判定する。** Unityは `[Serializable]` なクラス型フィールドをnullで保持しないため、設定クラス自体のnull判定では「未設定」を表現できない。参照型のフィールド（条件アセット）を判定に使う。
- **`EnemyDataAsset` のリストの並び順がそのまま段の発動順**になる。Inspector上の並べ替えが仕様に直結する。
- 設定は敵側（`EnemyDataAsset`）にのみ存在する。`CharacterStatus` 側の仕組みは陣営を問わないので、味方へ付与したくなれば `PlayerDataAsset` に同じ設定を足すだけで済む。

## やらないこと
- ギミック種別をまたぐ共通基盤の事前実装（2つ目が来てから作る。[D-001](../../../設計判断/敵ギミック/README.md)参照）
- 複数ギミックの同時発動時の優先順位（ギミックが1種類しかないため未定義）
