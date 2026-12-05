# 変更履歴

[English](CHANGELOG.md) | 日本語

## musubix8 0.1.1

- BDD の対応検査を修正し、シナリオ表のセル内にあるエスケープ済みの縦棒（`\|`）と、末尾の区切りを省略した行を扱えるようにしました。EARS の文型検査も同じ表の読み取り処理を使います。
- `sdd-tdd` に、リスクに応じた反例の選び方、準備処理の失敗と対象の検証条件（assertion）での Red を区別する方法、性能計測を機能の合否から切り離す手順を追記しました。
- 画面設計とブラウザーでの受入確認、外部入力と権限の設計、テスト・ビルド・CI の失敗原因を切り分ける手順を追加しました。いずれもエージェント向けの指針で、新しい自動判定ではありません。
- [アプリケーション開発手順書](docs/application-development-guide-ja.md)に、最初のアプリを作る手順と、pstack との比較実験で確認できた点・できなかった点を追記しました。

### リリース後の検証 — 2026-12-05

musubix8 0.1.1 を使い、Node.js 24 と SQLite で注文・在庫・支払い・発送・返金を扱う台帳を試作しました。
テストは15件すべて成功し、スキップはありませんでした。12要件すべてが EARS の文型検査を通過し、
`REQ → SCN → TEST` の対応検査と、12シナリオすべての現在の成功証跡を確認しました。

4プロセスで80件の注文を処理し、139回のリビジョン競合を再試行した後も、在庫・返金・監査記録の整合性を確認しました。
予約済みの商品 ID で在庫が保存されない不具合は、musubix8 本体ではなく試作アプリで再現・修正しました。
今回の範囲で musubix8 本体の不具合は観測されていません。強制終了後のクラッシュ復旧・実決済・本番認証・長時間負荷は未検証です。

## musubix8 0.1.0

- musubix7 0.1.8 を土台にした musubix8 の初版です。npm パッケージは `musubix8` で、`musubix8 init` が Copilot CLI と Claude Code 向けに3つのスキルを導入します。
- EARS 要件と Red → Green の TDD を維持し、Given/When/Then シナリオ、任意の `REQ → SCN → TEST` 対応検査、UI・API・CLI の実利用経路を使った検証手順を追加しました。
- シナリオごとの証跡状態を表示し、実行結果を現在のシナリオ対応と照合します。対応の記録がない旧結果は再実行が必要です。Node.js では必須テスト名が実際に成功したことを任意で照合できます。
- [アプリケーション開発手順書](docs/application-development-guide-ja.md)を同梱します。GitHub Actions はソースとアーカイブの検証までとし、npm 公開は手動で行います。

## 継承元 musubix7 の履歴

以下は musubix7 の各版です。公開日はcommit日ではなく、
[npm公開記録](https://registry.npmjs.org/musubix7)とリンク先のGitHub Releaseに基づく
**UTC日付**です。

### 0.1.8 - 2026-11-29

所有者依頼 [#45](https://github.com/nahisaho/musubix7/issues/45)、
[#46](https://github.com/nahisaho/musubix7/issues/46)。

- `sdd-tdd`に任意の自走プロファイルとサブエージェント委譲手順を追加しました
  （`references/autonomy.md`（日本語）。`SKILL.md`と`references/hosts.md`から参照）
  （[#45](https://github.com/nahisaho/musubix7/issues/45)）。プロファイルは依頼を完了まで進め、
  通常の設計判断を「AI承認」と記し、公開・破壊的または不可逆な操作・方針の弱体化・所有者だけが答えられる質問・
  アクセス不足・必須checkが実行できない場合は停止して報告します。委譲手順は、範囲を区切った作業を
  hostのサブエージェントへ渡します。Skill文面の指針であり、強制する仕組みではありません。
- リリース準備（[#46](https://github.com/nahisaho/musubix7/issues/46)）: `package.json`を0.1.8にし、
  archiveに入る`README.md` / `README-ja.md`とこの変更履歴を、公開前後で真偽が変わる記述がないようにしました
  （registryの状態は`npm view musubix7 dist-tags`に委ねます）。
- 実際の0.1.7 archiveとの同梱ファイルの差分（entryごとに比較）: 追加は
  `.github/skills/sdd-tdd/references/autonomy.md`、変更は`.github/skills/sdd-tdd/SKILL.md`・
  `references/hosts.md`・`README.md`・`README-ja.md`・`package.json`です。それ以外のentry
  （CLI、他のSkill、`ears.mjs`を含むhelper、GiNZA helper、license）は0.1.7とバイト一致します。
  archiveは29 entries（0.1.7は28）です。Git限定の変更（`docs/`、`examples/`、test、変更履歴）はarchiveに含みません。
- 未実施: 自走プロファイル・サブエージェント委譲の実host（Copilot/Claude）での実行、完全な自律のend-to-end実行、
  Node 22実行、OS matrix、GiNZA再実行。

### 0.1.7 - 2026-11-29（npm公開済み・tag・GitHub Release作成済み）

所有者依頼 [#42](https://github.com/nahisaho/musubix7/issues/42)、
[#43](https://github.com/nahisaho/musubix7/issues/43)、
[#44](https://github.com/nahisaho/musubix7/issues/44)。
[`v0.1.7` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.7)（commit `684cc2d`）と
[GitHub Release](https://github.com/nahisaho/musubix7/releases/tag/v0.1.7)を作成しました。
所有者が0.1.7をnpmへ手動公開しました。registry時刻は08:01:08.953Z UTC（日本時間17:01:08）で、
`latest`は2026-11-29 08:03（UTC）の確認時点で0.1.7です。registry archive
（`musubix7-0.1.7.tgz`、66,577 bytes、28 entries、SHA256
`634cfa542e7ad6da626c82161ba75c7dfaa81d0825de2b9c6f54da6681930f10`）は、Release添付のarchiveおよび
tagの同梱ファイルと一致します（28 entriesすべてを比較）。

- `sdd-tdd`に任意の補助`scripts/ears.mjs check [--strict] <spec.md>...`を追加しました。指定された
  ファイルだけを読み、`REQ ID | EARS要件 | ...`の行の文の形を5つのEARS型と複合形に照らして検査します
  （1応答・主語・曖昧語の警告）。旧形式の行は合格でなくskippedと報告します。gateではなく、EARS規格の
  validatorでもなく、通っても完全・正しいとは限りません。日本語の検査は`references/interview.md`の
  非規格の対応表現だけを根拠にした経験則です
  （[#42](https://github.com/nahisaho/musubix7/issues/42)）。
- リリース準備（[#43](https://github.com/nahisaho/musubix7/issues/43)）: `package.json`を0.1.7にし、
  archiveに入る`README.md` / `README-ja.md`を、0.1.7の公開前後で真偽が変わる記述がないように書き直しました
  （registryの状態は`npm view musubix7 dist-tags`に委ね、0.1.6・0.1.5は日付付きの履歴として残します）。
  そのため公開後にREADMEを訂正する必要はありません。
- 実際の0.1.6 archiveとの同梱ファイルの差（entryごとに比較）: 追加は
  `.github/skills/sdd-tdd/scripts/ears.mjs`、変更は`.github/skills/sdd-tdd/SKILL.md`・
  `references/helpers.md`・`references/interview.md`・`references/workflow.md`・`README.md`・
  `README-ja.md`・`package.json`です。他のentry（CLI、他のSkill、`contract.mjs`、`tdd.mjs`、GiNZA helper、
  ライセンス）は0.1.6とバイト一致です。
- archive`musubix7-0.1.7.tgz`: 66,577 bytes、28 entries（0.1.6は27）、SHA256
  `634cfa542e7ad6da626c82161ba75c7dfaa81d0825de2b9c6f54da6681930f10`。Git限定の変更（`docs/`、`examples/`、test、変更履歴）はarchiveに含まれません。
- 未実施: EARS形検査の実host（Copilot/Claude）での実行、Node 22での実行、OS matrix、GiNZAの再実行。

### 0.1.6 - 2026-11-29（tag・GitHub Release作成済み・npm公開済み）

所有者依頼 [#37](https://github.com/nahisaho/musubix7/issues/37)、
[#38](https://github.com/nahisaho/musubix7/issues/38)、
[#39](https://github.com/nahisaho/musubix7/issues/39)、
[#40](https://github.com/nahisaho/musubix7/issues/40)、
[#41](https://github.com/nahisaho/musubix7/issues/41)。
[`v0.1.6` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.6)と
[GitHub Release](https://github.com/nahisaho/musubix7/releases/tag/v0.1.6)を作成しました。
所有者が0.1.6をnpmへ手動公開しました。registry時刻は07:36:17.843Z UTC（日本時間16:36）で、
`latest`は2026-11-29 07:38（UTC）の確認時点で0.1.6です。registry archive
（`musubix7-0.1.6.tgz`、61,190 bytes、27 entries、SHA256
`ce9b263bd3a72df6c4d9a311137057a044dafa3fcb376a3294d9f048cce2a08d`）は、Release添付のarchiveおよび
tagの同梱ファイルと一致します（27 entriesすべてを比較）。公開済みarchive内のREADME（npmのpackageページ）は
公開前の文面（「Unreleased候補、`latest`は0.1.5」）で、訂正した`main`のREADMEはGit限定です。

- `sdd-tdd`が、EARS形の要件文（5構文と複合形、日本語対応は規格外の案内）、1要件1REQ ID、
  主語の明示、具体値、表`REQ ID | EARS要件 | 受入条件と反例 | テスト`を案内します。
  受入条件・反例・REQ→テスト対応の規則は変更ありません。
- `existing-code-requirements`は現状の観測挙動をEARSで書けますが、観測事実・推定意図・
  未知・要求された将来状態は分けたままです。
- Skill文面のみで、parser・validator・CLI・gateはありません。EARS構文は機械検査せず、
  EARS形でも完全とは限りません。網羅は仕様レビューで確認します
  （[#37](https://github.com/nahisaho/musubix7/issues/37)）。
- 公開済み0.1.5に合わせてREADME/CHANGELOGの状態記述を訂正し、ガイドへのリンクを絶対URLにしました
  （[#38](https://github.com/nahisaho/musubix7/issues/38)）。
- version 0.1.6とリリース準備（[#39](https://github.com/nahisaho/musubix7/issues/39)）、
  tagとGitHub Release（[#40](https://github.com/nahisaho/musubix7/issues/40)）。
- 0.1.6のnpm公開をREADME/CHANGELOGへ記録（[#41](https://github.com/nahisaho/musubix7/issues/41)）。
- 0.1.5のarchiveと異なる同梱ファイルは7つ: `sdd-tdd`の`SKILL.md`・`references/interview.md`・
  `references/workflow.md`、`existing-code-requirements`の`SKILL.md`、`README.md`、`README-ja.md`、
  `package.json`。0.1.5以降のGit限定の変更（`docs/`のガイド、`examples/`）はarchiveに含まれず、
  許可リストは27 entriesのままです。

### [0.1.5](https://www.npmjs.com/package/musubix7/v/0.1.5) - 2026-11-29

[#36](https://github.com/nahisaho/musubix7/issues/36) として 05:07:25.703Z UTC
（日本時間14:07）にnpmへ公開。`npm view`で`latest`とdist-tagsが 0.1.5 であることを確認。
registry archive（58,445 bytes、27 entries、SHA256
`2569e5ee61ea8c64118195ca506652cb6101bd9931f9eb6a675a711e10d632b5`）は
準備済みarchiveとバイト単位で一致します。
[`v0.1.5` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.5) は
`04cc365e521f8b0af3eb625c99c45c26725c3583`を指します。GitHub Releaseは作成していません。

- `technical-writing`のwrite/review共通の日本語Markdown太字spacing規約を追加。
  日本語本文に隣接する区切りの外側の半角空白1個、境界例、保護領域、最小提案を定め、
  GiNZAの文法判定結果とは扱いません
  （[#35](https://github.com/nahisaho/musubix7/issues/35)）。
- version 0.1.5と英日リリース説明を準備し、既存CLI、3つのSkill、
  optional依存、27ファイルのMIT配布を維持。GiNZA、Orca handoff、Windows修正は
  継承したものであり、新機能ではありません。
- 不変の`v0.1.4` source以後、Git限定で日本語AI Codingガイドとショッピングサイト例も
  追加されています。npmには同梱せず、READMEからGitHubのガイドへ参照します。

### [0.1.4](https://www.npmjs.com/package/musubix7/v/0.1.4) - 2026-11-28

所有者が手動でnpmへ公開した時刻は**04:56:12.148Z**（**日本時間13:56:12.148**）です。
**2026-11-28**の確認時点でnpm `latest`は**0.1.4**です。

- 公開`main`（`179c582cca3ce1d9cf2a3a365af4f9aad23e73dd`）から
  [#33](https://github.com/nahisaho/musubix7/issues/33)の候補を準備。
  package manifestを0.1.3から0.1.4へ上げ、英日リリース・配布説明を整理しました。
- 既存の27ファイル配布allowlist、CLI、3つのSkill全体、MIT表示を保全しました。
  optionalのOrca handoff、GiNZA技術文書支援、Windows修正は基準sourceから継承したもので、
  今回新規追加した機能ではありません。変更履歴・開発証跡・Python環境・モデルはnpm非同梱です。
- registry archiveは検証済みarchiveと全bytesが一致します（SHA256
  `35704845f78dcfe1ea0fd2675404cda079135a94d894c35093818a8986ed7dfb`）。
  全27ファイルは不変のannotated [`v0.1.4` tag](https://github.com/nahisaho/musubix7/tree/v0.1.4)のsource
  `d143ee1b35db199f3036534ff69905f2f2e1de02`と一致しています。
  このtagのGitHub Releaseは別途作成されていません。同梱READMEは準備時の説明を保持し、
  今回の公開状態の文書追補はそのarchiveには含まれません。

### [0.1.3](https://www.npmjs.com/package/musubix7/v/0.1.3) - 2026-11-27

npm公開時刻は**00:51:35.173Z**（**日本時間09:51:35.173**）です。
0.1.4公開前の**2026-11-28**の確認時点ではnpm `latest`は**0.1.3**で、
[`v0.1.3`のソースtag](https://github.com/nahisaho/musubix7/tree/v0.1.3)は存在します。
このtagに対応するGitHub Releaseは別の公開物であり、まだ公開されていません。
以下はGitの`main`の変更内容であり、
公開archiveと現在のsourceの同一性は未検証です。

- [`technical-writing` Skill](.github/skills/technical-writing/SKILL.md)を追加。
  根拠に沿う技術文書をhostが作成する`write`と、optionalのローカルGiNZA解析を根拠に
  日本語の修正案を出す`review`を提供します。執筆にはPython不要です。
  添削用の依存・モデルは明示セットアップで導入し、npm install/initでは取得しません。
  [#25](https://github.com/nahisaho/musubix7/issues/25)を参照してください。
- 3つ目のSkill全体・helper・optional依存宣言・ライセンス表示をinstaller/package候補に追加。
  既存の編集保護、全配置先の事前検査、同一内容の再実行で書き込まない挙動を維持します。
- Windows向けの開発検査を修正。空の抽出結果を拒否するLF/CRLF対応、npm CLIの安全な起動と
  エラー報告、file URLによるimport、symlink能力別のskip、tar一覧のLF/CRLFに対応しました。
  ファイル名・bytes・ライセンス・版の検査は弱めていません
  （[#26](https://github.com/nahisaho/musubix7/issues/26)、
  [#27](https://github.com/nahisaho/musubix7/issues/27)）。
- 所有者が2026-11-27に`83003da`でnative Windowsの修正受入を確認。
  **55件成功・失敗0件・symlink能力に限定した明示skip 7件**で、
  実際のnative `tar.exe`による正規archive受入・不正archive拒否も確認済みです。
  [#26の受入記録](https://github.com/nahisaho/musubix7/issues/26#issuecomment-7206626370)と
  [#27の受入記録](https://github.com/nahisaho/musubix7/issues/27#issuecomment-7206626402)が、
  以前の修正報告にある「native未検証」を更新します。skipをリンク安全性の成功とは扱いません。
  全OS・全hostワークフローやWindowsでのGiNZA/model実行の実証ではなく、
  広い受入範囲の[#15](https://github.com/nahisaho/musubix7/issues/15)は未完です。

### [0.1.2](https://github.com/nahisaho/musubix7/releases/tag/v0.1.2) - 2026-11-26

- 所有者が公開した、訂正・検証済みの**21ファイル**配布版です。
  `musubix init`、`sdd-tdd`、`existing-code-requirements`、MIT表示、英日READMEを含みます。
  registryのtarballと検証済み候補の全bytesが一致しています。
  `technical-writing`は**含みません**。
- [npm 0.1.2](https://www.npmjs.com/package/musubix7/v/0.1.2)は**23:44:00Z**、
  GitHub Releaseは**23:49:02Z**に公開されました
  （どちらも**日本時間2026-11-27**）。

### 0.1.1 / 0.1.0 - 2026-11-26

- npm公開時刻：[0.1.1](https://www.npmjs.com/package/musubix7/v/0.1.1)は**22:45:42Z**、
  [0.1.0](https://www.npmjs.com/package/musubix7/v/0.1.0)は**22:11:11Z**です
  （どちらも**日本時間2026-11-27**）。
- どちらの公開archiveも旧来の**8ファイル**配布で、`musubix` CLI、
  `existing-code-requirements` Skill、意図したライセンスファイルを含んでいませんでした。
  tagやdraft Releaseの説明とは区別し、後の完全な実装がこの2版で配布済みだったとは扱いません。
  **0.1.2**が訂正版として公開され、現在のnpm `latest`は**0.1.4**です。
