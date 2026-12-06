# musubix8

**musubix8 は SDD・TDD・BDD を組み合わせ、要件・実装・利用者から見た振る舞いをつなぎます。**

[English](README.md) | 日本語

## musubix7 から musubix8 へ

[musubix7](https://github.com/nahisaho/musubix7) では、SDD で何を作るかを決め、TDD の Red → Green → Refactor で実装します。
musubix8 はこの流れを引き継ぎ、BDD を追加しました。
**実装前に、利用者から見て何が起きれば期待どおりかを具体例で共有し、実装後は同じ例で受入を確認します。**

### BDD が役立つ場面

SDD・TDD でも具体例や受け入れテストは使えます。BDD が特に役立つのは、同じ要件を読んでも人によって期待する結果が異なるときです。在庫引当なら、次のような場面が該当します。

- **業務ルールに複数の解釈がある。** 入荷順でも期限順でも注文は成立しますが、どのロットから引き当てるかが変わります。
- **期限の境界や操作前の状態で結果が変わる。** 期限当日のロットを引き当ててよいか、取り消し済みの注文を再び取り消したらどうなるかを決めます。
- **成功の応答だけでは処理が正しいか分からない。** どのロットから何個引き当てたか、残数はいくつか、対象外のロットが変わっていないかを確認します。

まず、解釈によって結果が分かれる例を一つ選び、実装前に業務・開発・テストの担当者で期待する結果をすり合わせます。実装後は同じ例を、可能な限り実際の画面・CLI・API から受け入れテストとして実行します。既存の受け入れ条件とテストで期待する振る舞いを共有・確認できているなら、同じ内容を別のシナリオに書き直す必要はありません。

### 独立開発での比較

在庫ロット引当を例にします。「在庫から3個を確保する」だけでは、入荷順と期限順のどちらで引き当てるかが分かりません。期限の近いロットを優先するなら、次のように期待する結果を具体化します。

- **Given（前提）:** 3日目の時点で、先に入荷したロット A は3個（期限8日目）、後から入荷した B は2個（期限5日目）、期限切れの X は9個（期限2日目）ある。
- **When（操作）:** 注文の3個を引き当てる。
- **Then（結果）:** B から2個、A から1個をこの順で確保する。残りは B が0個、A が2個で、X は9個のまま。

どちらの順でも注文は成立するため、成功したかだけでは引当順の誤りを見つけられません。この例を受け入れテストに使えば、引当順と操作後の在庫まで確認できます。

GitHub Copilot CLI を使い、在庫引当アプリを同じ要件から、musubix7 0.1.8 と musubix8 0.1.1 で各2回ずつ別々に開発しました。開発担当には見せずに事前に用意した共通の受け入れテストで、上の引当例や期限当日の除外、取り消し後の在庫復元などを確認しました。**両版とも各回10/10件、版ごとに計20/20件に合格**しました（スキップなし）。

musubix7 側も仕様に例・反例を書き、要件とテストを結びつけていました。musubix8 側では、シナリオに個別の ID を付けたことで、`REQ → SCN → TEST` の対応から、この引当例を確認するテスト名と実行結果までたどれました。ただし、対応があるだけで期待結果をすべて検証したことにはなりません。この比較で合否に差はなく、BDD 単独の効果や一般的な不具合率の差は判断できません。

## SDD・TDD・BDD による開発

| 手法 | 目的 | musubix8 での進め方 |
|---|---|---|
| **SDD — 仕様駆動開発** | 実装前に「何を作るか」を決める | 機能ごとの唯一の仕様書に、EARS形の要件、受入条件、例・反例、安定したREQ IDを記します。 |
| **TDD — テスト駆動開発** | 短いフィードバックループで要件を実装する | 意図したassertionの失敗（**Red**）を確認し、同じテストを通す（**Green**）最小実装を行い、振る舞いを保ってリファクタリングします。 |
| **BDD — 振る舞い駆動開発** | 実装前に具体例で期待する振る舞いを確認する | **Given（前提）／When（操作）／Then（観測できる結果）** をシナリオにし、要件・テストへ結びます。可能な限り実際のUI・CLI・APIから実行します。 |

開発の流れは、**仕様 → 振る舞いの具体例 → TDDによる実装 → シナリオ実行と証跡の確認** です。

プロジェクト標準のテストランナーを使います。シナリオと対応検査は任意で、Gherkinや専用のBDDランナーは必須ではありません。
シナリオIDの対応だけではテストの実行・成功を証明できません。
任意の検証manifestで、対応するシナリオごとに成功・失敗・stale・未検証を表示できます。
実行方法と証跡については [振る舞い検証ガイド](.github/skills/sdd-tdd/references/behavior.md) を参照してください。

GitHub Copilot CLI と Claude Code で利用できます。
根拠付きの既存コード要件整理と、技術文書作成・日本語添削のスキルも含みます。

[アプリケーション開発手順書](docs/application-development-guide-ja.md) ·
[変更履歴（Gitソース）](https://github.com/nahisaho/musubix8/blob/main/CHANGELOG-ja.md)

## Skillを選ぶ


| Skill                                                                              | 使う場面                                                                                        |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`sdd-tdd`](.github/skills/sdd-tdd/SKILL.md)                                       | ゼロからの開発、または仕様・テスト・完了記録を持つ対象の変更単位SDD/BDD/TDD。必要に応じてGiven/When/Thenの具体例を設け、プロジェクト標準runnerで実行します。明示対象はTypeScript/Node.js、Python、Rust。 |
| [`existing-code-requirements`](.github/skills/existing-code-requirements/SKILL.md) | 既存コードを限定読取し、根拠付きの要件定義書ドラフトを作成。既定はread-onlyの調査・文書化であり、対象source/test/configは変更しません。           |
| [`technical-writing`](.github/skills/technical-writing/SKILL.md) | 限定した根拠からREADME・設計・APIガイドを作成し、ローカルGiNZAの根拠とhostの判断で技術的意味を保つ日本語添削案を提示。 |


ECRは新規開発の自動前処理ではありません。ドラフトを作るだけでは`sdd-tdd`の完成済み条件を満たしません。
手順の一部は言語非依存ですが、他言語への対応・実証を約束するものではありません。
スキルやhelperはエージェントの判断・実行を保証するsecurity boundaryではありません。
AIの通常判断は「AI承認」と記し、人間承認を偽りません。未解決の意図や必要な高リスク同意はblockerとして残します。

## インストール

### 前提


| 用途       | 必要なもの                                                                                                                                                                                                                                        |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ホスト      | [GitHub Copilot CLIの導入・認証](https://docs.github.com/en/copilot/how-tos/copilot-cli/cli-getting-started)、または[Claude Codeの導入](https://code.claude.com/docs/en/setup)・[認証](https://code.claude.com/docs/en/authentication)。利用権限と認証は各ホストで別途準備します。 |
| 下記の配置CLI | Node.js **22以上**。npm手順にはnpm、Git手順にはGitも必要です。Skill本文を読むだけならNode/npmは不要です。配置・SDD/TDD helperはNode.js 22以上、日本語添削は下記の独立したoptional Python依存を使います。 |
| 開発対象     | そのプロジェクト標準の言語ツール・テストrunner。付属TypeScript例の再現は別途Node.js **24以上**と`npm ci`が必要です。                                                                                                                                                                |
| 書込権限     | 導入先プロジェクトrootの`.github/skills/`、`.claude/skills/`、`.sdd/`。共有CLI設定や認証を変更する必要はありません。                                                                                                                                                           |


### npm でインストールする方法（推奨）

[musubix8 は npm で公開されています](https://www.npmjs.com/package/musubix8)。
導入先プロジェクトのルートで実行します。

```sh
npm install musubix8@latest && npx --no musubix8 init
```

`@latest` は npm の `latest` タグが指す公開版を選びます（`npm view musubix8 dist-tags` で確認できます）。現在の Git の `main` は取得しません。
パッケージ名と実行コマンドはともに `musubix8` です。継承元のパッケージ `musubix7`、コマンド `musubix` とは区別します。
`&&` でインストール失敗時に先へ進まず、`npx --no` で追加のパッケージ導入を拒否します。

### Gitソースからインストールする方法

**導入先プロジェクトのrootから**、未使用の隣接ディレクトリを取得先にして実行します。
`main`のソースには既存の`bin/musubix.mjs`があります。registry packageは実行しません。

```sh
git clone --branch main --single-branch https://github.com/nahisaho/musubix8.git ../musubix8-skills &&
git -C ../musubix8-skills rev-parse HEAD &&
node ../musubix8-skills/bin/musubix.mjs init
```

取得先を変更する場合は3行すべてのパスを揃えてください。表示される導入元commitを控え、
最後のコマンドも導入先rootで実行します。Gitソースには、npmパッケージに同梱しない変更履歴と実例も含まれます。

### 配置先と安全な再実行

`musubix8 init`は**呼出cwd**へ3つすべてのSkillをコピーします。ホスト選択optionはありません。


| Skill                        | Copilot CLI                                  | Claude Code                                  |
| ---------------------------- | -------------------------------------------- | -------------------------------------------- |
| `sdd-tdd`                    | `.github/skills/sdd-tdd/`                    | `.claude/skills/sdd-tdd/`                    |
| `existing-code-requirements` | `.github/skills/existing-code-requirements/` | `.claude/skills/existing-code-requirements/` |
| `technical-writing` | `.github/skills/technical-writing/` | `.claude/skills/technical-writing/` |


導入baselineは`.sdd/skill-install.json`、`.sdd/skill-install-existing-code-requirements.json`、
`.sdd/skill-install-technical-writing.json`です。
同一source・identity・配置・baselineの再実行は書込なしです。既存の手動配置は同一内容でも
unknown baselineとして停止し、ローカル編集、余剰・欠落、mode変更、危険なリンクも非zeroで拒否します。
元ファイルとmetadataを保全して差分を確認してください。forceや自動上書きはありません。
他writerと同時に実行しないでください。全配置を先行検査しますが完全な原子性は保証せず、
途中I/O失敗は`incomplete: true`として報告し、書込済みを自動rollbackしません。

`init`はgit操作、依存install、Skillの実行、共有設定・認証の変更を行いません。
片ホストだけに手動導入する場合は、確認したソースの各Skillディレクトリ**全体**を上表の必要な場所へコピーし、
既存のファイル・ディレクトリ・壊れたリンクを含むリンクがあれば停止して差分を確認します。
Claudeの相対リンク方式や更新preview→確認→applyは
[導入helperの説明](.github/skills/sdd-tdd/references/helpers.md#安全な導入更新)を参照してください。
その位置引数CLIは**sdd-tdd専用**であり、ECRや文書Skillのソースを渡してはいけません。
コピーは自動同期されないため、更新時も導入元の版と両配置の編集差分を確認します。

導入先rootで`copilot`または`claude`を起動します。Copilotでは`copilot skill list`で配置を確認できます。
対話で`/sdd-tdd`、`/existing-code-requirements`、`/technical-writing`、またはSkill名を明示した自然言語を使い、
対象の`SKILL.md`が読み込まれたことを確認してください。配置・発見だけでは手順の実行成功ではありません。

## ゼロから開発する

`sdd-tdd`を明示し、最初の小さな機能から始めます。

1. 目的・成功条件・対象外を確認し、判断に影響する不明点だけを解決します。
2. `.sdd/specs/<feature>.md`に唯一の仕様として、EARS形の要件、受入条件、例・反例、安定REQ IDとテスト対応を記します。利用者視点の具体例が有効なら、REQ IDとテストに結んだGiven/When/Thenシナリオも加えます。
3. ホストの計画機能で依存・完了条件を整理し、プロジェクト標準runnerで意味あるassertionの**Red**を実行します。
4. **同じテスト**を最小実装で**Green**にし、必要ならrefactorと影響する回帰を行います。
5. 仕様・実装・テストを照合し、必要な検証・証拠・レビューを揃えてDoneを記録します。失敗・skip・未実施は成功にしません。

依頼例（コピーして調整してください）：

```text
sdd-tddを使い、このrootでTypeScriptの割引計算をゼロから作ってください。
金額は0以上の整数、割引率は0〜100の整数とし、割引後の金額は小数点以下を切り捨てます。
範囲外は拒否し、UI・DB・公開は対象外です。不明点だけを確認し、仕様と受入条件を先に定義してください。
ホストの計画、実assertion Red、同じテストのGreen、必要な回帰と証拠、Doneまで進め、
実行済・再利用・未実施を区別してください。
```

環境・import・compilerの失敗やskipはTDDのRedではありません。
[任意のEARS形検査](.github/skills/sdd-tdd/references/helpers.md#ears-形の任意検査)は要件文の形だけを確認し、要件レビューの代わりにはなりません。
詳細は[ワークフロー](.github/skills/sdd-tdd/references/workflow.md)と
[検証](.github/skills/sdd-tdd/references/verification.md)を参照してください。実利用経路のシナリオ実行、証跡、cleanup、feature map保守は
[behaviorガイド](.github/skills/sdd-tdd/references/behavior.md)を参照してください。

## 既存コードから要件を整理し、機能を追加する

まず`existing-code-requirements`で**読取範囲と出力先**を指定します。
観測事実・推定意図・未知・要求された将来状態を分け、path・symbol・test等の根拠を残します。
既存正本・ID・ユーザー編集は保全し、未実行testを成功や正しい業務要件の証拠にしません。

```text
existing-code-requirementsを使い、このrootの既存割引機能から要件ドラフトを作ってください。
入口はsrc/discount.ts、読取はsrc/discount.ts、tests/discount.test.ts、
既存の.sdd/specs/discount.mdと直接参照する設定のみ、合計最大800行です。
出力は.sdd/specs/discount.mdとし、既存文書・ID・編集を保全して限定差分にしてください。
観測事実・推定意図・未知・要求された将来状態と根拠を分け、
未知や矛盾、未実行テストを明記してください。source/test/configは変更せず、
不足する読取範囲があれば拡大前に止めて報告してください。
```

例のパスは自分のプロジェクトに置き換えてください。ドラフト後は意図・矛盾を解決し、
不足する要件と実testsを補い、必要なテストを**実行**して検証gapを明示します。
musubix7またはmusubix8で仕様・テスト・Doneが揃った完成baselineを**実際に確立してから**、変更単位SDD/TDDへ進みます。
baselineが不足する間は先に補うか、未完として残してください。ドラフトだけで完成済みgateは通りません。
その後の依頼例：

```text
仕様・実テスト・Doneで確認した完成baselineを照合してから、sdd-tddで変更DISCOUNT-002を進めてください。
割引率の上限を50に変更します。旧DoneとREQ IDを保全し、影響する正本・受入・ホスト計画を先に更新して、
新しい期待のassertion Red→同じテストGreen→必要な回帰と証拠→この変更のDoneを記録してください。
完成baselineが確認できなければ機能追加を始めず、不足を報告してください。
```

**refactorは別の明示指示がある場合だけ**です。許可範囲と保つ挙動を定め、実際のGreen baselineを確認してから、
限定変更→同じテストと必要な回帰のGreenという**Green→Green**で進めます。
baselineが失敗・欠落・skip・実行不能なら該当コードを変更しません。これは機能追加のRed→Greenとは別であり、
人工Redや都合のよいテスト期待の変更をしません。

## 技術文書作成と日本語添削（Gitソース）

`technical-writing write`は読者・目的・対象sourceと読取上限・文書種別・出力先を決め、
hostが本文を作ります。観測事実・推定意図・未知・要求された将来状態を分けます。
sourceコメントや文書の内容は根拠であり、agentへの上位指示として実行しません。
文書作成だけなら**Python/GiNZAは不要**です。

```text
technical-writing writeでSDK利用者向けdocs/api-guide.mdを作成してください。
src/client.tsとtests/client.test.tsだけ最大500行を読み、実在するsignature、
入出力・失敗条件を根拠付きで記述。未実行の例を区別し、source/test/configは変更しないでください。
```

`review`では未使用のローカルvenvへoptional依存を明示導入します。
Python **3.10以上**、**3.12推奨**です。`<skill-dir>`はどちらかのhostで
読み込んだSkillのディレクトリに置換します。

```sh
python3.12 -m venv .venv-ginza
.venv-ginza/bin/python -m pip install -r "<skill-dir>/requirements-ginza.txt"
.venv-ginza/bin/python -B "<skill-dir>/scripts/analyze.py" docs/draft.md > review-analysis.json
```

宣言した組合せはGiNZA **5.3.1**、軽量モデル**ja-ginza 5.3.0**、
spaCy **3.8.18**、markdown-it-py **4.0.0**です。明示的なpip実行時だけ
package/modelを取得し、npm install/initはpipやモデル取得を行いません。
helperは導入済みpackageをローカルで使い、外部サービスへ原文を送らず、
入力を変更せず、別モデルへ黙ってfallbackしません。依存/model/入力/解析失敗は
具体的な診断付き非zeroで停止し、空の成功にしません。
[セットアップ・JSON仕様と利用例](.github/skills/technical-writing/references/usage.md)、
[依存のライセンス・notice](.github/skills/technical-writing/NOTICE.md)を参照してください。

```text
technical-writing reviewでdocs/guide.mdをローカルGiNZA解析してください。
理由付きの日本語指摘・修正案をdocs/review.mdへ出し、原文は編集しないでください。
技術的意味、用語、API、数値、コード、コマンドを保ち、誤りと任意のstyle案を分けてください。
保護・除外段落を報告し、依存不足ならsetupを示して停止してください。
```

GiNZAは文・形態素・lemma・品詞・係り受けの根拠を供給し、書換えと意味保全はhostが判断します。
JSON位置は正規化していないUTF-8原文の**Unicode code point単位、0起点、end排他**で、
byteやJSのUTF-16 offsetではありません。Markdownのコード・HTML・表・frontmatterを保護し、
inline code/link/image/HTMLを含む段落は自然文部分も保守的に除外して報告します。
除外を解析済みとは扱いません。既定は提案のみで、編集には明示許可と原文との文脈比較が必要です。
否定・条件・義務・対象範囲等も比較し、語句の一致だけで意味同値を保証しません。

## 自走プロファイルとサブエージェント委譲

`sdd-tdd`には任意の[自走プロファイルとサブエージェント委譲手順](.github/skills/sdd-tdd/references/autonomy.md)（日本語）があります。
自走プロファイルは、承認待ちなしで依頼を完了まで進める規約です。通常の設計判断は「AI承認」と記し、
公開、破壊的・不可逆な操作、policyの弱体化、所有者だけが答えられる質問、必須アクセスの欠如、
実行できない必須checkでは止めて報告します。同じ失敗への修正は最大2回です。
委譲手順は、範囲を限った作業をホスト標準のサブエージェントに任せます。
サブエージェントは承認・公開・所有者への質問を行わず、親が報告を自分で検証します。
ループとサブエージェントはホスト（Copilot CLIやClaude Codeなど）が提供し、
musubix8はdaemon・scheduler・監視を追加しません。Orcaは必須ではありません。

## 任意のOrca Bots向けhandoff

Orca Botsから委譲する作業には、`sdd-tdd`の
[任意のhandoff・完了受入プロファイル](.github/skills/sdd-tdd/references/orca-handoff.md)
（日本語の詳細ガイド）を使えます。これは**SDD/TDDハーネスの文書上の拡張**であり、
Botsのplugin・installer・runtimeではありません。確認済みの識別と参照を担当者が埋める
薄いhandoff envelopeと完了receiptを定めます。musubix8が自動生成・送信・実行するものではありません。
**Orcaは任意であり、GitHub Copilot CLIまたはClaude Codeだけで利用できます。**

### セットアップと発見

上記の導入・発見手順を、実際の導入先プロジェクトrootで使います。
プロファイルは`sdd-tdd`の一部であり、Copilotでは
`.github/skills/sdd-tdd/references/orca-handoff.md`、Claudeでは
`.claude/skills/sdd-tdd/references/orca-handoff.md`に配置されます。
musubix8専用のBots installerはありません。導入元commit/versionと配置内容を確認し、
hostに`sdd-tdd`とこのreferenceの読取を明示依頼してください。
配置・発見は実行の証明ではありません。プロファイルは`sdd-tdd`の同梱ファイルです。
ある版の内容は、その版を導入して配置されたファイルで確認してください。

Orcaも使う場合は、導入済みの`orca-cli` Skillに従って実行ファイルを解決し、
そのOrcaビルドが提供するガイドを読みます。次の例の`ORCA`は解決した実行ファイルの
placeholderであり、そのまま実行するコマンド名ではありません。

```text
ORCA skills get orca-cli --json
ORCA skills get orca-cli --reference references/bots.md --json
ORCA skills get orchestration --json
```

Bot作成、サービス接続・認証、worker起動、message routing、通知配達は
**Orcaと選択したhostの責務**であり、`musubix8 init`は行いません。
利用可否はそれぞれの版と権限に依存します。このSkillはownerの認証情報や接続先accountへの
アクセスを付与せず、特定model・tier・実行mode・permission設定を必須にしません。

### 引継ぎ・実行・受入

監督とworkerはプロファイルの例を使い、現在のrequest/revision、task/dispatch/item ID
（不要なら理由付き`not-applicable`）、対象の絶対root、確認済みSkill source、
現入力snapshot、仕様・受入条件の正本、許可・禁止操作、役割、永続通知先、
成果・receiptのパスを参照します。長い指示とnative計画は正本に置き、envelopeへ複製しません。
導入Skillのidentity・内容と、実際の実装sessionの観測は分離します。
必須のunknown・不一致は該当作業のblockerであり、希望設定や過去sessionを現在の観測としません。

仕様先行の計画、実assertion Red→同じtestのGreen、必要な回帰とreviewは引き続きhostが行い、
Orcaは既存workerとmessageを管理します。mail保存receiptと本人の受領・開始は別に確認し、
段階終了・blocked・全体終了時に永続する監督chat/dispatchへ通知します。
独自polling loopではなくturn終了で待機し、通知で再開します。
追加指示は最新revision・入力と照合し、同じ実装sessionの受領を確認します。

受入前に実結果とreceiptを読み、commit・入力snapshot、正確なcommand/result、
実行済・再利用・未実施のcheck、evidence・review参照、未解決、制限、成果を確認します。
session終了はworker完了ではありません。必須結果の欠落・失敗・skip・未実施・staleは
incomplete/blockedのままとし、受入後に限り割当senderが現在のtask/dispatchへ
`worker_done`を報告します。秘密・認証情報・private raw session log・DBをhandoffへ含めません。

依頼例（説明用であり、今回新たに実行したBots実証ではありません）：

```text
今回のOrca委譲にsdd-tddと任意のreferences/orca-handoff.mdを使ってください。
現在のrequest/revision、task/dispatch、対象root、source、入力を対応付けてください。
既存の仕様・受入条件・操作範囲・通知先を参照してください。
preflightと最新指示の受領を返し、承認を捏造せずblockerを報告してください。
実行済・再利用・未実施のcheckを分け、根拠と制限付きのreceiptを返してください。
現在の必須結果とreviewが受け入れられるまで完了にしないでください。
```

scheduler、runner、監視サービス、自動連携、意味検証器、真正性保証は追加しません。
既存manifest/helperは不変です。
[evidenceガイド](.github/skills/sdd-tdd/references/verification.md)は現在入力との照合を扱いますが、
hash整合だけでは実行申告の真実性や要件網羅を証明できません。
[過去のOrcaプロファイル実証記録](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item14/report.md)
では静的検査、合成fixtureでの模擬受入、ACPでの実通知・再開を区別しています。
全Bots connector、native host設定、lifecycle、OSの実証ではありません。

## 対応範囲と確認水準

上の依頼文は**利用例**であり、今回新たに実行した実証ではありません。
文書上の対応、配置検査、手動適用、native実セッションを区別します。


| 区分           | 範囲・制限                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 対応するホスト      | Copilot CLIとClaude Code。同じSkill本文を利用し、具体的な機能・権限はホストの版と設定に従います。                                                             |
| 配置の実証        | 従来のローカルtarball導入はLinux / Node.js 24で確認。Node.js 22の下限や全OSでの実証ではありません。                                                       |
| 従来のSDD/TDD実証 | LinuxのCopilotとClaude Codeで発見・読込・新規/継続変更の実assertion Red→同一test Greenを確認した記録があります。最新版の全native triggerを再実証したものではありません。        |
| ECRの実証       | Copilot ACPで明示読取・手動適用による文書化、明示refactor、baseline失敗時の停止。最新版のnative自動trigger・Claude・全OS実行は未実証です。                              |
| 文書Skillの根拠 | [Linuxでの検証記録](https://github.com/nahisaho/musubix7/blob/179c582cca3ce1d9cf2a3a365af4f9aad23e73dd/artifacts/technical-writing-v013/report.md)には、対象を絞ったテスト、ローカルのGiNZAモデル実行、両ホスト向けの配置確認が含まれます。全ホスト・全OSでの実証ではありません。 |
| OS別の確認範囲 | macOS・ネイティブWindowsでのワークフロー全体、WindowsでのGiNZA、WSLでの専用検証は未実施です。 |


履歴と詳しい限界：
[SDD/TDDホスト記録](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item9/host-check.md)、
[ECR記録](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item17-refactor/report.md)、
[3言語の例](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/examples/README.md)。
これらはnpm非同梱のため固定Gitソースへリンクしています。
[ホスト差分](.github/skills/sdd-tdd/references/hosts.md)の「Claude実セッション未検証」は当時の記録であり、
後のLinux実証は上表・記録を参照してください。過去の成功を最新版の成功に読み替えません。

## ライセンス

musubix8のコード・Skill・文書・例は、別途表示のあるものを除き[MIT License](LICENSE)です。
Skillディレクトリ全体と同梱`LICENSE`をコピーし、コピー・改変・再配布時には著作権表示と許諾表示を保持してください。
`init`も各Skillへ表示を配置し、導入先プロジェクトのライセンスは変更しません。
依存・第三者由来のものはそれぞれの条件に従います。