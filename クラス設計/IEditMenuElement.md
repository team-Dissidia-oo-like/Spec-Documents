---
tags: [Edit, Model, 基底インターフェース]
defined_file: Assets/Project/Scripts/Edit/Model/Menue/IEditMenuElement.cs
---

# IEditMenuElement

## 概要
- Edit画面の各要素(ミッション一覧の1件、キャラクタースロットの1枠、など)が共通して実装するインターフェース。[EditMenuManager](EditMenuManager.md)が構築する5画面分の要素リスト(`MissionSelectElement`/`DifficultySelectElement`/`HomeElement`/`CharacterSelectElement`/`EnemyInformationElement`、いずれもこのインターフェースの実装だが定義はこのファイル外)を、[EditCursorSystem](EditCursorSystem.md)がジェネリックに(`FindElement<T>`/`FindBackIndex<T>`のように)扱うために存在する。

## メンバー
```csharp
public interface IEditMenuElement
{
    EditMenuElementType _editMenuElementType {get;}
    EditMenuType _menuType {get;}
    int _instanceIndex {get;}
    void Confirmed();
}
```
- `_editMenuElementType`(`EditMenuElementType`) — この要素の種別(MissionFrame/MissionDifficulty/CharacterFrame/Character/EnemyFrame/EnemyInformation/Submit/Back、このファイル内で定義されたenum)。[EditMenuManager](EditMenuManager.md)が`Back`種別の要素を検索してBackIndexを求めたり、`Submit`種別を判定したりするのに使う。
- `_menuType`(`EditMenuType`) — この要素がどの画面に属するか。[EditMenuManager](EditMenuManager.md)の`Backup`がこの値を使ってスタックに積む`CursorSetupData`を組み立てる。
- `_instanceIndex`(int) — 画面内でのインデックス。[EditCursorSystem](EditCursorSystem.md)の`_cursorIndex`と対応させて、カーソル位置から要素を逆引きするために使われる。
- `Confirmed()` — 確定操作を受けたときに呼ばれる。実装側はここで自身の型に対応するSubject(例: `OnConfirmedFromMissionSelect`)へ`OnNext(this)`するだけで、確定後の遷移判断は行わない(`IEditMenuElement.cs:1-10`のコメント通り、実際に何が起きるかは購読側の[EditMenuManager](EditMenuManager.md)の`OnXxxConfirmed`ハンドラが決める)。

## 設計意図
- インターフェース自体は「確定されたことを通知するだけ」の薄い契約にとどめ、画面遷移などのビジネスロジックを一切持たない。これにより[EditCursorSystem](EditCursorSystem.md)は各画面の要素の中身を知らなくても「カーソル位置に対応する要素を探して確定させる」という操作だけを共通に扱え、遷移ロジックは[EditMenuManager](EditMenuManager.md)側に一元化されている。
