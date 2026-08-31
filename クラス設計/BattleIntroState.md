---
tags: [Battle, Model]
defined_file: Assets/Project/Scripts/Battle/Models/System/Intro/BattleIntroState.cs
---

# BattleIntroState

## 概要
- 戦闘開始時のキャラクター出現演出(FieldCharacter_ParentView)が完了したかどうかを表す、単純なReactivePropertyのラッパー。
- 初期値falseで保持し、NotifyFinishedが呼ばれるとtrueに切り替わる。
- BattleLoopはIsFinishedがtrueになるまで最初のターン進行を待機し、Turn/AllyStatus等のViewはこれを購読して表示開始タイミングを判断する、という「演出完了の合図」を仲介する役割を担う。

## 各メソッドの解説

### NotifyFinished
- `_isFinished`をtrueにするpublicメソッド。
- FieldCharacter_ParentView(キャラクター出現演出を行うView)が演出完了時に呼ぶ想定(クラスコメントに明記)。
- 引数
  - なし
