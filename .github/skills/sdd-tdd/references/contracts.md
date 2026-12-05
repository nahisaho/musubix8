# 任意の明示対応・変更照合

既存の手動手順と evidence manifest はそのまま利用できる。この補助は opt-in。Node 22以上、対象 root で `node <skill>/scripts/contract.mjs check contract.json`。失敗は `ok:false` / exit1。`bind contract.json` はbindingを標準出力するだけでファイルを書き換えない。判断・参照を先にレビューし、返ったオブジェクトを `binding` に保存する。古い成功をbindし直しただけでは再検証にならない。

```json
{
  "specs":[".sdd/specs/feature.md"],
  "tests":["tests/feature.test.mjs"],
  "links":[{"req":"REQ-FEATURE-01","test":"TEST-FEATURE-01"}],
  "inputs":[".sdd/specs/feature.md","tests/feature.test.mjs","src/feature.mjs"],
  "change":{
    "id":"feature-change-2","kind":"bugfix","previousDone":["feature-done-1"],
    "owner":".sdd/specs/feature.md",
    "refs":[{"path":".sdd/specs/feature.md","status":"unaffected","reason":"正しい仕様のまま実装修正"}],
    "impacts":{
      "requirements":{"status":"unaffected","reason":"正しい要件を維持"},
      "specification":{"status":"unaffected","reason":"既存ACの修正"},
      "design":{"status":"unaffected","reason":"既存設計どおり"},
      "plan":{"status":"updated","reason":"native task feature-change-2 を新設"},
      "tests":{"status":"updated","reason":"回帰assertionを追加"},
      "api":{"status":"unaffected","reason":"既存API互換"},
      "data":{"status":"unaffected","reason":"schema不変"},
      "config":{"status":"unaffected","reason":"設定不変"}
    }
  }
}
```

正本のMarkdown表の先頭セル `| REQ-FEATURE-01 |` を定義とし、テストは一行の `// SDD-TEST: TEST-FEATURE-01`（Python `#`、Rust `//`、HTMLコメントも可）を明示宣言とする。ID定義と同じ対応ペアの重複、未知・未対応ID、空集合は拒否。複数REQに一つのTEST、その逆は可。本文中のID言及は定義ではない。独自言語構文解析も自動テスト生成もしない。fixture内のマーカー文字列は宣言ではないよう単独行にしない。

## 振る舞いシナリオの任意対応検査

`.sdd/specs/<feature>.md` のシナリオ表は `Scenario ID | REQ ID | Given | When | Then` の5列とし、各 `SCN-...` 行に既存の `REQ-...` と空でない3条件を記す。対応が必要なテストには `BDD-TEST: SCN-FEATURE-01 TEST-FEATURE-01` markerを一行で宣言する。`SDD-TEST` 定義と既存の `links` によるREQ/TEST対応も引き続き必要。

コマンド例などでセルに縦棒を書く場合は `\|` にする（インラインコード内も同じ）。行の先頭の `|` は必要だが、末尾の区切りは省略できる。

scenario行または `BDD-TEST` markerを使う契約では、全シナリオが少なくとも一つのmarkerに対応すること、markerのシナリオ・テストIDが正本と同じ宣言テストファイルに存在すること、scenarioのREQとTESTが既存 `links` に結ばれることを `contract.mjs check` が検査する。シナリオ/TESTの重複、未知ID、形式不正、対応漏れは拒否する。複数scenarioから同じTESTへの対応は可。scenario行もmarkerもない既存contractは従来どおりで、BDD対応は必須化しない。

この検査は明示IDの機械的整合のみ。Given/When/Thenの意味、期待値、公開境界を通るか、markerが実行されたテストに属するか、テストが実際に実行・成功したかを証明しない。native runnerを別に実行し、必要な結果をevidence manifest/currentに記録する。Gherkin parserや自動test生成はしない。

`change` は新変更を検査するときのみ付ける。`kind` は feature/bugfix/refactor。`previousDone` は宣言した旧IDで新IDと異なることを確認するだけで、過去履歴を探索しない。旧Done自身は消さず必要な完了記録をrefsとinputsに追加する。所有正本はspecsの一つでrefsにも必要。各refと8領域の判断は updated/unaffected と具体的理由。必要な他正本・設計・設定・テスト・旧Doneの選択は担当者の責任。refs/specs/testsは全てinputsに含める。正しい仕様に無意味な更新は要求しない。

bindingは宣言（binding自身以外）のSHA256とinputsの内容照合。全入力を自動発見せず、Git/履歴を読まず、意味・実行真正性・security boundaryではない。対応検査に成功してもnative tests、入力前後照合、意味レビュー、全体gateを省略しない。`io` は対応定義と入力の内容read回数/UTF-8元bytesのみ（CLIのcontract読込、module/metadata/物理I/Oは含まない）。
