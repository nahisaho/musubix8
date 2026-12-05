# musubix8 コマンドマニュアル

対象: musubix8 v0.1.1。要件定義から実装までの流れと自然言語による依頼例は [アプリケーション開発手順書](application-development-guide-ja.md) を参照してください。日常の開発はホストの AI に自然言語で依頼し、導入、テストの再現、検証結果の照合が必要な場面でコマンドを使います。

| 目的 | コマンド |
|---|---|
| 3つのスキルを導入する | [`musubix8 init`](#1-導入とスキルの起動) |
| EARS 要件文の形を調べる | [`ears.mjs check`](#2-ears-要件文を確認する) |
| 要件・シナリオ・テストの対応を調べる | [`contract.mjs bind` / `check`](#3-要件とテストの対応を確認する) |
| テストを実行する | [`node --test` など](#4-実際のテストを実行する) |
| 現在の検証結果と入力を照合する | [`evidence.mjs snapshot` / `record` / `check`](#5-検証結果を記録し現在の入力と照合する) |
| Red → Green の記録を確認する | [`tdd.mjs check`](#6-tdd-の実行記録を照合する) |
| 作業に使う資料を絞る | [`context.mjs`](#7-関連資料だけを取り出す) |
| `sdd-tdd` の更新差分を事前確認する | [`install.mjs preview` / `apply`](#8-sdd-tdd-の導入更新を事前確認する) |
| 日本語 Markdown をローカルで解析する | [`analyze.py`](#9-日本語文書の解析結果を取得する) |

以下は POSIX シェルの例です。特に指定がない限り、**開発先のプロジェクト root** で実行します。導入と Node.js ヘルパーには **Node.js 22 以上**が必要です。構文欄の `<...>` は置換する引数、`[...]` は省略可、`|` は選択肢です。例の `split`、ファイル名、ID は実際のプロジェクトのものに置き換えてください。

## 1. 導入とスキルの起動

npm に公開された版を使う場合は、`npm view musubix8 dist-tags` で版を確認してから実行します。

```sh
npm install musubix8@latest && npx --no musubix8 init
```

`@latest` は npm の `latest` タグを選びます。版を固定する場合は `npm view musubix8 versions` で公開済みの版を確認し、例えば `musubix8@0.1.1` と指定します。`npx --no` は実行時の追加パッケージ導入を拒否します。ローカルのソースから導入する場合は、取得したソースのパスを指定します。

```sh
node "/path/to/musubix8/bin/musubix.mjs" init
```

`init` は、開発先の `.github/skills/` と `.claude/skills/` に3つのスキルをコピーし、`.sdd/` に導入情報を保存します。既存のローカル編集や未知の手動配置を検出した場合は上書きしません。標準出力の JSON で `ok`、`changed`、失敗時の `issues` を確認してください。同じ配置を再確認しただけなら `changed: false` です。`incomplete: true` の場合は一部に書き込み済みの可能性があるため、再実行の前に導入先と記録を確認してください。`init` 以外の公開サブコマンドや `--force` はありません。

導入後に開発先 root で、使用するホストの `copilot` または `claude` を起動します。対話では `/sdd-tdd`、`/existing-code-requirements`、`/technical-writing`、またはスキル名を明示した自然言語で依頼します。これらは `musubix8` のサブコマンドではありません。

以降は、ロードした `sdd-tdd` の配置先に合わせて、同じシェルで次のいずれかを設定します。

```sh
skill=.github/skills/sdd-tdd    # Copilot CLI
# skill=.claude/skills/sdd-tdd  # Claude Code を使う場合
```

## 2. EARS 要件文を確認する

```text
node <skill>/scripts/ears.mjs check [--strict] <spec.md> [<spec.md> ...]
```

```sh
node "$skill/scripts/ears.mjs" check --strict .sdd/specs/split.md
```

対象は `REQ ID | EARS要件 | 受入条件と反例 | テスト` の4列の要件表です。標準出力の JSON で `checked`、`errors`、`warnings`、`skipped` を確認します。`--strict` を指定すると警告も失敗になります。対象行の検査結果とスキップされた行は別なので、終了コード0でも `skipped` がないか確認してください。文の形だけの検査であり、業務要件の正しさや網羅性を判定しません。詳しくは [EARS 形の任意検査](../.github/skills/sdd-tdd/references/helpers.md#ears-形の任意検査) を参照してください。

## 3. 要件とテストの対応を確認する

```text
node <skill>/scripts/contract.mjs bind|check <contract.json>
```

例えば `.sdd/split-contract.json` を次のように作ります。パスはすべてプロジェクト root からの相対パスです。`inputs` には `specs` と `tests` の全ファイルに加え、実装や設定など関連する入力を含めます。

```json
{
  "specs": [".sdd/specs/split.md"],
  "tests": ["tests/split.test.mjs"],
  "links": [{"req": "REQ-SPLIT-01", "test": "TEST-SPLIT-01"}],
  "inputs": [".sdd/specs/split.md", "run.mjs", "tests/split.test.mjs"]
}
```

テストファイルに単独行のコメント `// SDD-TEST: TEST-SPLIT-01` を置きます。シナリオ表を使う場合は、同じファイルの別の行に `// BDD-TEST: SCN-SPLIT-01 TEST-SPLIT-01` も置きます。

```sh
node "$skill/scripts/contract.mjs" bind .sdd/split-contract.json
```

`bind` は宣言と入力のハッシュを JSON で返すだけです。出力オブジェクトを確認して、契約の `binding` に保存します。入力の JSON に標準出力をリダイレクトすると元ファイルが消えるので、出力先は分けてください。

```sh
node "$skill/scripts/contract.mjs" check .sdd/split-contract.json
```

`check` は ID の対応と保存済み `binding` を照合し、標準出力に `ok` と `issues` を返します。不一致なら終了コード1です。対応や入力を変更した場合は影響範囲を確認してください。`bind` を更新するだけではテストの再実行になりません。[契約 JSON の詳細](../.github/skills/sdd-tdd/references/contracts.md)を参照してください。

## 4. 実際のテストを実行する

以下は **プロジェクト標準のテストランナー**の例で、musubix8 のコマンドではありません。

```sh
node --test tests/split.test.mjs
node --test --test-name-pattern='^split remainder$' tests/split.test.mjs
```

1行目は対象ファイルのテスト、2行目は名前を絞ったテストです。実行したテスト名・件数、失敗理由、スキップ、終了コードを確認します。Node.js の名前フィルターは、該当テスト0件でもファイル自体が成功として数えられ、終了コード0になる場合があります。**終了コード0だけで対象テストが通ったと判断しないでください。**

TDD では、意図した assertion failure を Red とし、実装後に同じコマンドで同じテストの Green を確認します。起動失敗、import エラー、スキップは Red ではありません。Python や Rust のプロジェクトでは、例えば `python -m unittest` や `cargo test` など、プロジェクトで決めたランナーを使います。

## 5. 検証結果を記録し、現在の入力と照合する

```text
node <skill>/scripts/evidence.mjs snapshot <input>...
node <skill>/scripts/evidence.mjs record <manifest.json> <check-id> <incoming.json>
node <skill>/scripts/evidence.mjs check <manifest.json> [--json]
```

以下は、`split` のチェック `cli` を記録する `.sdd/verification/split/manifest.json` の例です。`inputs` には、設定や依存のロックファイルを含め、実際に関連するファイルをすべて指定します。`scenarios` は任意です。

```json
{
  "checks": [{
    "id": "cli",
    "command": "node --test tests/split.test.mjs",
    "inputs": [".sdd/specs/split.md", "run.mjs", "tests/split.test.mjs"]
  }],
  "scenarios": [{"id": "SCN-SPLIT-01", "checks": ["cli"]}]
}
```

1. 実行前に、受け入れ用ファイル `.sdd/verification/split/pending-result.json` を `{"id":"cli","status":"incomplete","executed":false}` として用意し、`record` します。失敗したらテストを開始しません。
2. `snapshot` で `inputs` の全ファイルをハッシュ化し、保存します。宣言した native command を実行し、出力・終了コード・スキップを観測します。同じ `snapshot` を実行後にも取り、ハッシュが一致することを確認します。
3. 結果ファイル `.sdd/verification/split/result.json` に、宣言どおりの `id` と `command`、実行結果に基づく `status`、`executed`、`exitCode`、`skipped` を記入します。`inputs` には `snapshot` が返したパスと SHA-256 の対応をそのまま入れます。シナリオを宣言した場合は、当該チェックで実際に確認した ID の集合（例: `"scenarios":["SCN-SPLIT-01"]`）も記録します。`pass` は対象を実行し、成功・終了コード0・スキップ0を確認した場合だけ記入します。

次のコマンドは、各手順のファイルを用意してから順に実行します。一括実行ではありません。

```sh
verification=.sdd/verification/split
# 手順1
node "$skill/scripts/evidence.mjs" record "$verification/manifest.json" cli "$verification/pending-result.json"
# 手順2: この例の宣言入力。実行前と実行後で同じファイルを指定する
node "$skill/scripts/evidence.mjs" snapshot .sdd/specs/split.md run.mjs tests/split.test.mjs
# 手順3: 実行結果を用意した後
node "$skill/scripts/evidence.mjs" record "$verification/manifest.json" cli "$verification/result.json"
node "$skill/scripts/evidence.mjs" check "$verification/manifest.json" --json
```

`record` は `current/<check>.json` と `history/` を更新します。テストは実行しません。`check` は通常 `PASS` または `INCOMPLETE`、`--json` では `ok`、`issues`、`io`、シナリオ宣言時は `scenarios` も返します。未完了は終了コード1です。シナリオの状態は `pass`（成功）、`fail`（失敗）、`stale`（現在のコマンド・入力・対応と不一致）、`unverified`（未実行・中断・確認不足など）です。コマンド、入力、シナリオの対応を変えた場合は以前の成功結果を流用せず、必要な検査を再実行します。中断を示す `.pending` がある場合、強制削除せず [中断時の手順](../.github/skills/sdd-tdd/references/verification.md#更新手順native-command-は担当者が実行)に従います。この照合だけでは、結果の真正性や受入条件の網羅性は保証されません。

### Node.js で必須のテスト名を照合する

必要なら、チェックに `"nodeTests":["split remainder"]` を指定し、musubix8 同梱の Node.js 用レポーターを使います。最新パッチの Node.js 22 または 24 で、標準のプロセス分離を使用します。次の例は `verification` ディレクトリと、まだ使っていない `split-report.json` を出力先とします。

```sh
node --test --test-name-pattern='^split remainder$' \
  --test-reporter=spec --test-reporter-destination=stdout \
  --test-reporter="./$skill/scripts/node-test-report.mjs" \
  --test-reporter-destination="$verification/split-report.json" tests/split.test.mjs
node "$skill/scripts/evidence.mjs" snapshot "$verification/split-report.json"
```

manifest の `command` と結果に実際のコマンドを記録し、レポーターのファイルは `inputs` に含めます。成功結果の `nodeReport` に `path` と実測した `sha256` を入れます。実行時に生成するレポート自体は実行前の `inputs` には含めません。`check` は、必須名の実テストがそれぞれ1回成功したことをレポートと照合します。同名テストの重複、スキップ、todo、対象0件は成功にしません。他の言語やブラウザーのチェックにはこの指定は不要です。[manifest・結果 JSON の詳細](../.github/skills/sdd-tdd/references/verification.md)を参照してください。

## 6. TDD の実行記録を照合する

```sh
node "$skill/scripts/contract.mjs" bind .sdd/verification/split/tdd.json
node "$skill/scripts/tdd.mjs" check .sdd/verification/split/tdd.json
```

まず [TDD の記録形式](../.github/skills/sdd-tdd/references/helpers.md#tdd記録)に従って実行済みの `events` と `inputs` を用意します。**2行目は、1行目の出力を `tdd.json` の `binding` に保存した後**に実行します。機能追加・バグ修正では assertion Red → Green、挙動不変の整理では既存 Green → Green を記録します。テスト、コマンド、テスト入力が同じであることなどを照合し、失敗時は JSON の `issues` と終了コード1を返します。テスト自体は実行しません。

## 7. 関連資料だけを取り出す

```text
node <skill>/scripts/context.mjs <index.json> req:ID|feature:NAME|file:PATH <max-UTF8-bytes>
```

```sh
node "$skill/scripts/context.mjs" .sdd/context.json req:REQ-SPLIT-01 12000
```

[資料インデックス](../.github/skills/sdd-tdd/references/helpers.md#必要資料だけを選択)に `nodes` と依存 `deps`、関連ファイル `paths` を宣言してから実行します。セレクターは完全一致で1件に絞り、上限は正の UTF-8 バイト数です。成功時は対象と宣言済み依存の内容を Markdown で標準出力に返します。対象不明・重複・欠落・循環・上限超過なら、標準出力は空で終了コード1です。自動の依存解析ではありません。

## 8. `sdd-tdd` の導入・更新を事前確認する

`install.mjs` は **`sdd-tdd` 専用**です。3つのスキルを導入する通常操作は `musubix8 init` を使います。下の `source_skill` は実際の配布元に置き換えます。開発先に既にコピーされたスキルを導入元にしてはいけません。

```text
node <source>/scripts/install.mjs preview|apply <source> <target-root> copy|link <identity> [--adopt]
```

```sh
source_skill=/path/to/musubix8/.github/skills/sdd-tdd
node "$source_skill/scripts/install.mjs" preview "$source_skill" "$PWD" copy musubix8@0.1.1
```

`preview` は書き込まず、`ok`、`baseline`、`differences`、問題があれば `issues` を返します。`ok: true` と差分、導入元・対象 root・`copy`・版またはコミットなどの識別ラベルを確認し、反映するときだけ同じ引数で実行します。

```sh
node "$source_skill/scripts/install.mjs" apply "$source_skill" "$PWD" copy musubix8@0.1.1
```

`copy` は両ホストにコピー、`link` は Claude Code 側を Copilot CLI 側への相対シンボリックリンクにします。`--adopt` は既存の手動配置と**完全一致する導入元**を基準として登録する場合に限ります。差分を強制上書きするオプションではありません。[導入・更新の詳細](../.github/skills/sdd-tdd/references/helpers.md#安全な導入更新)を参照してください。

## 9. 日本語文書の解析結果を取得する

文章作成だけなら依存の追加は不要です。GiNZA を使ったレビューだけ、Python 3.10 以上（3.12 推奨）と専用仮想環境を用意します。以下の venv と出力ファイルには未使用の名前を指定してください。`writing_skill` は読み込んだスキルの配置先に合わせます。

```sh
writing_skill=.github/skills/technical-writing
python3.12 -m venv .venv-ginza
.venv-ginza/bin/python -m pip install -r "$writing_skill/requirements-ginza.txt"
.venv-ginza/bin/python -B "$writing_skill/scripts/analyze.py" docs/draft.md > review-analysis.json
```

`analyze.py` は UTF-8 Markdown のファイル、または `-` で標準入力を受け取り、解析の根拠を JSON で返します。原文は編集しません。出力を原文と同じファイルにリダイレクトしないでください。依存やモデルの不足、無効な入力は非ゼロで終了し、別モデルに自動で切り替えません。Windows のコマンドと出力形式は [セットアップと利用例](../.github/skills/technical-writing/references/usage.md) を参照してください。

## 本体を保守する場合

musubix8 **本体のソース root** では、`npm test` がリポジトリの回帰テストです。`node scripts/check-package.mjs <npm-pack.json> <expected-version>` は、`npm pack --json` の結果と同じディレクトリに置いた実アーカイブについて、バージョン、全項目と内容、ライセンスを照合します。インストール済みスキルやアプリのテストとは別の操作であり、npm への公開は行いません。
