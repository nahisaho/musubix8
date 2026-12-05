# 任意の小さな補助

Node.js 22以上。既存の手動手順、native計画/runner、evidence manifestを置換しない。すべてagentの宣言とローカル入力整合の検査であり、実行真正性・意味・security boundaryではない。

## TDD記録

`node <skill>/scripts/tdd.mjs check tdd.json`。bindingは `contract.mjs bind tdd.json` の出力を保存する（ファイル自動編集なし）。実行後の記録を整合確認するだけでコマンドを実行しない。redの実出力を読みassertionと環境/compiler失敗/skipを区別してから記録する。

```json
{
  "kind":"feature",
  "inputs":["spec.md","src.mjs","test.mjs",
    ".sdd/verification/feature/red.log",".sdd/verification/feature/green.log"],
  "events":[
    {"phase":"red","test":"TEST-X","command":"node --test test.mjs",
     "start":100,"end":110,"executed":true,"status":"fail","exitCode":1,
     "skipped":0,"assertionFailures":1,"otherFailures":0,
     "log":".sdd/verification/feature/red.log",
     "testInputs":{"test.mjs":"<実測snapshotのSHA256>"}},
    {"phase":"green","test":"TEST-X","command":"node --test test.mjs",
     "start":120,"end":130,"executed":true,"status":"pass","exitCode":0,
     "skipped":0,"assertionFailures":0,"otherFailures":0,
     "log":".sdd/verification/feature/green.log",
     "testInputs":{"test.mjs":"<同一snapshotのSHA256>"}}
  ]
}
```

start/endは同じ時計の非負安全整数（例: epoch ms）、前event終了<=次開始。feature/bugfixはred→green。refactorは最初をphase:baseline/status:pass/exitCode:0/assertionFailures:0とし既存Greenを記録する。人工Red不要。各eventのtest/command/testInputsは同一で現在のtest内容と一致させる。テスト本体・関連fixture/config等を含めるかの判断は担当者。inputsには正本/実装/テスト/設定等のGreen時入力を選びbindingする。記録とログの真実性をhashや時刻だけで保証しない。過去記録を更新版helperで受理しても過去成功の信頼度は上がらない。

実際の記録では、同一の対象テストと同一commandをRed/Greenの両方で実行し、出力と終了コードを別ログへ保存する。次の二つのPOSIX shell例の間で実装を変更し、test selectorとpathはprojectのrunnerに合わせる:

```sh
set +e
node --test --test-name-pattern='purchase request' tests/procurement.test.mjs > .sdd/verification/procurement/red.log 2>&1
red_exit=$?
set -e
printf 'Red exit=%s\n' "$red_exit"
```

Redログで対象assertionの失敗を確認し、テストを変更せず実装を更新した後、同じshell/sessionでGreenを実行する:

```sh
set +e
node --test --test-name-pattern='purchase request' tests/procurement.test.mjs > .sdd/verification/procurement/green.log 2>&1
green_exit=$?
set -e
printf 'Red exit=%s; Green exit=%s\n' "$red_exit" "$green_exit"
```

Greenログで同じassertionの成功を確認してから、観測した各command・exit・skip・failure分類・時刻・ログpathをeventへ記録する。`log` は任意の参照情報で `tdd.mjs check` は内容を検証しないため、保全したいログpathは `inputs` に含めてbindingする。`tdd.mjs check` 自体はnative commandを実行しない。記録に含める `testInputs` hash は、Red/Green間で同じテスト内容が保たれたことを現在のファイルと照合する。

## EARS 形の任意検査

`node <skill>/scripts/ears.mjs check [--strict] <spec.md> [<spec.md> ...]`。既定のワークフローの gate ではなく任意。指定されたファイルだけを読み、Git・走査・履歴・ネットワーク・プロジェクトのコード実行はしない。

- 対象は先頭セルが `REQ-...` の表の行で、`REQ ID | EARS要件 | 受入条件と反例 | テスト` の4列のものだけ。2列目を [interview](interview.md#要件文は-ears-で書く) の型（常時・イベント駆動・状態駆動・異常系・オプション・複合）と照合する。英語は When/While/Where/If…then/shall、日本語は同ファイルの非規格の対応表現（…とき、…間、…場合は、…なければならない）だけが根拠で、形態素解析はしない。
- エラー（exit 1）: 型なし、1行に複数の応答（`shall` が複数、`かつ`/`そして`、`ならない` が複数）、主語なし、応答なし、検査したファイル間での REQ ID の重複、空セル、検査できた行が0件。
- 警告（`--strict` のときだけ失敗）: 曖昧語（appropriate, fast, quick, user-friendly, as needed/necessary, etc., 適切, 高速, 素早, 迅速, 使いやすい, 必要に応じて, など）、応答内の `、`。
- 4列でない行（旧形式の表）は `skipped: not an EARS-form table` として別に報告し、合格にしない。
- 出力は JSON（`ok`、行ごとの `status`/`pattern`/`errors`/`warnings`、`skipped`、`note`）。ファイル不在・usage 誤りは stderr の `ERROR:` で exit 1。

検査するのは文の形だけで、完全・正しさ・目的適合は検査しない。通っても要件が完全・正しいことを意味せず、日本語は誤検出・見逃しがありうる。EARS 規格の validator ではなく、仕様レビュー、受入条件と反例、REQ→テスト対応（`contract.mjs`）、AI承認の代わりにならない。

## 振る舞いシナリオの任意対応検査

`contract.mjs check` はscenario表と `BDD-TEST: SCN-... TEST-...` markerがある契約に限り、scenario→REQ→TESTの明示対応も検査する（[contracts](contracts.md#振る舞いシナリオの任意対応検査)）。既存の `links` とtest markerは引き続き使い、scenario/TESTは多対多にできる。scenarioがない旧契約には影響しない。

この検査はID対応とローカル入力bindingだけで、Given/When/Thenの正しさやnative runnerの実行・成功は保証しない。scenarioはプロジェクトのnative test runnerで実行し、実際の結果は [verification](verification.md) の手順で記録する。markerを追加しただけで実行済みにしない。

## 安全な導入・更新

```text
node <source-skill>/scripts/install.mjs preview <source-skill> <target-root> copy <source-version-or-SHA>
node <source-skill>/scripts/install.mjs apply <source-skill> <target-root> copy <source-version-or-SHA>
```

copyはCopilot/Claudeの両配置に同一内容をコピー。linkはClaudeを同じprojectのCopilot本体への相対symlinkにする（作成権限が必要）。空白pathはshellで引用する。source識別文字列は担当者が確認したversion/SHA等、ファイルhashも `.sdd/skill-install.json` に記録する。識別ラベル自体の真正性は保証しない。source root自体のsymlinkと既存project内のtarget symlinkは扱うが、tree内部のsymlink/特殊fileやproject外に解決するtargetは明示拒否。

previewは一切書き込まず差分（add/change/unchanged）とbaselineを返す。sourceを読めるだけで更新承認とはしない。applyも現在内容を再照合し、全配置の同一性確認後だけmetadataを更新する。metadataは小さな導入baselineで履歴台帳ではない。source treeの走査は導入境界だけ、通常gateでは行わない。

同一source/identity/配置/baselineでのapplyは書込なしのno-op。
位置引数CLIと `installSkill` の既定はsdd-tddのまま。npmの `musubix8 init` は
同じ実装の `installSkills` APIで3つのSkillを指定し、全Skill/hostの検査後にcopyする。
sdd-tdd以外は `.sdd/skill-install-<skill>.json` を使用し、既存baseline形式を変えない。
配布sourceとdestinationの重なりも拒否する。未知baselineを自動採用しない。

既存手動導入は **unknown baseline**、そのままapplyしない。元コピーと編集を保全し、現在導入と完全一致する既知sourceを明示して `preview ... --adopt`、確認後 `apply ... --adopt` でbaselineを採用できる。不一致はadoptでも拒否。Claude配置がない場合は不足配置だけ作成する。その後新sourceでpreview→apply。unknownを新sourceで上書きするforceはない。既知baselineに対するローカル編集/余剰/欠落/リンク変更、source削除、mode変更は拒否し手動レビューを要求する。元metadata/コピー/履歴は復旧用に保全する。

directory削除/置換、共有設定変更、npm公開はしない。並行writer/電源断に対する原子的更新ではない。途中失敗はok:false/incomplete:trueでmetadataを成功へ更新せず、書込済みファイルも自動rollback/削除しない。元コピーと比較し手動復旧する。

## 必要資料だけを選択

```json
{"nodes":[
  {"id":"feature","reqs":["REQ-X"],"features":["favorites"],"files":["src.mjs"],
   "paths":["spec.md","src.mjs"],"deps":["tests"]},
  {"id":"tests","reqs":[],"features":[],"files":["test.mjs"],
   "paths":["test.mjs"],"deps":[]}
]}
```

`node <skill>/scripts/context.mjs index.json req:REQ-X 12000`。selectorはreq:/feature:/file:の完全一致で一意にする。依存は宣言nodeのdepsのみ。曖昧/未知selector、選択closureの未知依存/不足資料/循環、不正UTF8、overflowはexit1、stderrにcomplete:falseと理由、**stdoutは空**。影響不明は検証拡大し、依存を推測しない。

成功時stdoutは `## path\n本文\n` を依存先から一度ずつ出すUTF8資料のみで、JSONラッパーや余分な改行なし。その実byte数<=上限（ぴったり成功）。APIのbytesはstdoutと同じ計算、ioは内容readだけ。index/module/metadata/物理I/O、stderr診断は資料上限に含まない。選択closure外の資料とhistoryは読まない。全repo検索/semantic engineはない。indexの網羅・意味と選択範囲の判断はagentの責任で、手動検索も利用できる。
