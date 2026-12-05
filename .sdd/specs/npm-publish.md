# npm公開準備

## musubix8 v0.1.0 の手動公開

musubix8 の最初の npm パッケージは `musubix8@0.1.0` とし、`musubix8 init` が3つのスキルを両ホストに配置する。
アーカイブには日英 README、アプリケーション開発手順書、CLI、スキルとライセンスを含める。テスト、開発証跡、実例は含めない。
既存の archive 検証で全項目・内容・ライセンスを確認し、検証した同一ファイルと SHA-256 を手動公開用に渡す。
GitHub Actions の手動起動はソース SHA・バージョン・テスト・アーカイブの検証のみ。npm 認証や公開は所有者が手元で行う。

以下は継承元 musubix7 の公開方式と検証記録（Issue23 / item19 revision4 以降）であり、musubix8 の公開には適用しない。

## 目的・権限

所有者item17 e312がnpm公開をGitHub Actionsへ限定し、e316がEnvironment
`npm-publish` のSecret `NPM_TOKEN`を指定した。revision3のOIDC優先を置換する。
今回許可はローカルworkflow/手順の準備だけ。push/tag/PR/release/Actions dispatch/
npm publish、Secret/Environment/npm認証設定の変更は行わない。
開始入力は568d998e074880a54178d663acb4d4beb3c92c9e。
Issue22のMITとIssue24の安全initは維持し、Issue23全体の完了/Closeは主張しない。

## 受入

| REQ | 観測可能な条件 | TEST / 検証 |
|---|---|---|
| REQ-PUB-01 | workflow_dispatchだけが開始条件。対象versionと40桁commitを必須入力とし、checkout HEADとpackage versionの一致を公開前に確認する。単一GitHub-hosted Linux job、contents:readだけ、公式Actionの確定SHA固定 | workflow静的検査、公式資料 |
| REQ-PUB-02 | jobのenvironmentはnpm-publish。Secret参照は最後の公開stepのNODE_AUTH_TOKENだけ。空なら値を表示せず非zero。OIDC/id-token、token自動fallback、秘密付きenv全体出力、ローカルtoken利用なし | workflow静的検査 |
| REQ-PUB-03 | 既存Node回帰とnpm packを実施し、実tarballのversion/allowlist/全file内容/各SkillのMIT表示を検査する。その同一tgzをhash再確認後に公開する。再packしない | TEST-PUB-ARCHIVE、ローカル実pack/検査 |
| REQ-PUB-04 | private:true仮gateは公開可能なmanifestと矛盾するため除去し、手動開始・厳密な入力・Environmentの外部運用を公開境界とする。除去自体は公開承認/公開実行ではない | manifest/README/workflow review |
| REQ-PUB-05 | 初回登録も同じActions経路。名前/所有権/期限/権限/2FA等は外部前提で、設定済み申告やHTTP404を認証成功/未設定へ読み替えない。公式資料と未実証を明示する | README、report/receipt |

## 最小設計（AI承認）

新runner/サービス/依存は不要。小さいread-only pack verifierと既存node:testを使う。
単一jobの順序はcheckout → Node24/npm11確認 → commit/version確認 → 既存tests →
pack → 同一tgzのallowlist/内容/license検査 → hash再照合 → publish。
runtime依存がないためnpm ci/installは不要で、package-manager-cacheは無効とする。
publishは標準setup-node registry設定と所有者指定tokenを使い、--ignore-scriptsを付ける。
id-token権限は与えず、provenanceは生成しない。この方式をOIDC/provenance実証とはしない。
Actionは公式の現在tagから確認したcommitへ固定する。GitHub-hosted runner以外は未検証。

packageの公開先identityはmusubix7 / nahisaho/musubix7 / npmjs registryに明示する。
初回0.1.0はローカル候補のままで、提供形態/対象版/実公開は所有者の別判断。
Environment保護は外部設定であり、名前を記しただけでrequired reviewerが有効とは主張しない。
公式npm文書は2027年1月にtoken direct publish廃止予定としているため、実公開時点に再確認する。
期限/権限不足やstage-only tokenでは失敗し、別方式へ自動変更しない。

## 計画・完了条件

native todoのpublish-spec → publish-red → publish-implementation → publish-validation →
publish-deliveryで新しい変更として追跡する。実archive破損/余剰/欠落を拒否するassertion
Red→同一test Green、影響する既存Node回帰とpack/init、workflowの必要な静的確認を行う。
command/env/入力hash、旧current/納品保全、source subset/実tgzの全entry hash、
Issues22/24とIssue23の方式/実装/外部前提を分けたreport/receipt、coauthored local commit、
最終cleanを保存する。実Actions/registry公開/Secret動作/全OSは未実施として残す。

## 変更 PUB-SOURCE-01（Issue23 / item20、2026-11-27、AI承認）

所有者e335がmain/push/v0.1.0/Actions公開、e347がworkflow登録更新を承認した。
上記のローカル準備限定は当時の記録として維持する。既存v0.1.0 tagのsource
`43d76b8ba487d2986e3273296ee7d2c8ac867405`は移動せず、main上のworkflow定義だけを更新する。

| REQ | 観測可能な条件 | TEST |
|---|---|---|
| REQ-PUB-06 | workflow定義SHAと公開source入力SHAを分離する。checkoutは入力commitを明示し、40桁形式・実HEAD一致・workflow定義SHAの祖先であることを公開前に検査する。不一致/非祖先は非zero | TEST-PUB-SOURCE |

最小設計（AI承認）: checkoutの`ref`を既存commit入力へ向け、`fetch-depth: 0`で
workflow定義の履歴を含めて祖先照合する。checkout直後の小さいshell stepで境界を検査する。
履歴取得はCI公開境界だけで、製品Skillの通常gateを変更しない。
tag移動やpackage変更より、既存sourceを明示checkoutする方が版の同一性を保てる。
新trigger/job/matrix、認証変更、runtime/package/README変更は不要。
既存REQ-PUB-01のHEAD一致と他のversion/archive/token gateは保つ。

検証は実Git履歴を使う焦点testのassertion Red→Green、Actions構文とshell構文。
既存suite/pack成功はsource不変で再利用し、実Actions inventoryのid/path/stateを
登録受入とする。登録未完/公開未完は別に残し、旧Doneを上書きしない。

## 変更 PUB-RELEASE-011（Issue23 / item20、AI承認）

所有者e385「v0.1.1で公開する」により、正しい製品manifestを0.1.1へ上げ、
既存手動Actionsで新版source/tag/Release/npmを対応させる。
先行npm0.1.0は旧branchの8ファイル版であり、受入source43d76b8の20ファイル版とは異なる。
既存npm版/tag/draftを変更・削除せず、新しい版を使うのが最小の互換性維持策である。
安定REQ-PUB-01〜06、bin/API/Skill/host/MIT/init安全性は変更しない。
version/README/直接依存正本だけを更新し、新機能・自動移行は追加しない。
焦点は既存npm-init/skills tests、実0.1.1 packの全entry guard、実Actions必須gate。
公開済みなら再publishせず内容確認、未完runは正確なID/URLで引き継ぐ。

## 変更 PUB-PREPARE-012（Issue23 / item20、AI承認）

所有者e414によりnpm公開は所有者手動へ移管し、e445が正しいmainからの0.1.2準備を承認した。
既存0.1.0/0.1.1は旧8ファイル版として公開済みのため上書きしない。
version・英日READMEの現状注意・直接依存正本だけを更新し、既存21-entry契約と
CLI/両Skill/MIT/安全init/runtime依存なしを維持する。推奨latest commandは変えない。
履歴と既存REQ-PUB-01〜06は保全するが、今回はActionsを開始しない。

最小設計（AI承認）: 最終sourceから単一tgzを作り、既存文書/配布契約testと
全entry/bytes/MIT guardで確認後、そのtgzだけを隔離targetへ導入してlocal bin/init/no-opを確認する。
同tgzとchecksumを所有者へ渡し、旧cwdの暗黙publishでなくarchiveを直接指定してもらう。
OTP/認証は所有者の端末だけで扱う。新version/tagは0.1.2だけ、旧tag/draftは不変。
通常push/annotated tagとdraft準備までとし、npm公開・registry確認・GitHub Release公開は別段階。

## 変更 WIN-PORT-013（Issue #26 / #27、item20 e486、AI承認）

開始候補はGiNZA Skillを含む40d30445c1e3b909c3dce80ee9d3f9e20592dd73。
独立branch `nahisaho/windows-portability-v013` で0.1.3を維持する。
観測不具合はIssue #26/#27のnative Windows報告であり、このLinux環境での実行観測とは区別する。
期待仕様は既存の文書検査・subprocess禁止・安全init・厳密なarchive検証の維持であり、
Windows全体の製品サポート宣言ではない。元REQ/Doneとtechnical-writingの正本は保全する。

| REQ | 追加の観測可能な受入 | TEST / 検証 |
|---|---|---|
| REQ-WIN-01 | LF/CRLFのSkill frontmatter、JSON/shell fence、workflow scriptを抽出する。英日READMEの期待する3 shell blockを非空で比較し、不一致/不正文書を拒否する | skills/publish既存testと焦点回帰 |
| REQ-WIN-02 | no-subprocess guardをfile URLでimportし元invariantを保つ。npmは引数配列のまま起動しlaunch errorを明示する | evidenceの既存guard test、実npm pack |
| REQ-WIN-03 | symlink fixtureのdirectory/file能力不足だけを理由付きskipとし、copyと独立検証を実行する。予期しないerrorは失敗のまま | skills/npm-init既存安全test |
| REQ-WIN-04 | tar listingのLF/CRLF区切りだけを扱いfilename/source bytesをtrimしない。exact entry、version、MIT、全bytes、extra/missing/content拒否を維持 | TEST-PUB-ARCHIVEとlisting回帰、実27-entry pack |
| REQ-WIN-05 | affected testsと正規/不正archiveをnative Windowsで確認する。未実施なら受入未完のまま安全なclone/bundle手順を渡す | native実行receipt（現在未実施） |

最小設計（AI承認）: test内の既存抽出を小さい共有helperへ寄せる。
テキスト検査だけで行区切りを解釈し、配布source/解析入力のbytesは変更しない。
npmは既存npm_execpathまたはNode隣接CLIをNodeで直接起動しshell:trueを使わない。
symlinkはfixture内でfile/dirごとに実際に試し、既知の能力不足以外をcatchしない。
tarは終端の区切り1つだけを除き、各行の区切りCRだけを扱う。
全面正規化・Windows丸ごとskip・新process frameworkより限定的で安全な方法を選ぶ。
API/DB/metadata/配布allowlist/versionの移行なし。GiNZA/Python/model実装は不変。

計画はnative todo `win-spec → win-red → win-fix → win-check → win-delivery`。
CRLF/nonempty/malformed assertion Red→同じtest Green、必要な既存tests、
実packのallowlist/全bytes/MITと拒否caseを確認する。GiNZA実モデル結果は
`artifacts/technical-writing-v013/report.md` の不変sourceに対する根拠を再利用し再解析しない。
Linux結果だけでnative Windows完了とせず、Issue #15/#26/#27やitemをcloseしない。
push/main merge/tag/Release/npm公開/Actions dispatch、共有設定/権限変更は行わない。
結果は `artifacts/windows-portability-v013/report.md`、取得可能なbundle/checksumと
PowerShell手順はsession添付へ保存する。

## 変更 PUB-PREPARE-014（Issue #33 / item35、2026-11-28、AI承認）

所有者の「0.1.3は公開済みなので、0.1.4として公開準備」を根拠に、
公開main `179c582cca3ce1d9cf2a3a365af4f9aad23e73dd`から最小候補を作る。
manifest版と英日README/変更履歴だけを更新し、CLI/全3Skill/依存/27-entry
allowlist/MIT/既存安全initを保全する。既存機能を新版の新規機能と称さず、
公開済み0.1.3とのsource同一性は未検証のまま区別する。旧仕様・Done・tag・npm版は不変。

| REQ | 今回の観測可能な受入 | 検証 |
|---|---|---|
| REQ-PREP-014-01 | 0.1.4は未公開候補、latestはregistry確認時の0.1.3と英日で区別する。推奨installはlatestのまま | 既存skills文書/command検査、registry exact/latest確認、意味レビュー |
| REQ-PREP-014-02 | 最終local commitから単一実tgzを作り、version/全entry/全bytes/CLI/3Skill/MIT/英日READMEを照合する | 既存TEST-PUB-ARCHIVE、check-package、commit blob照合 |
| REQ-PREP-014-03 | 同一archiveをscripts無効で隔離導入しlocal binで両host配置、全Skill bytes、編集保護、再実行無書込を確認する | 既存npm-init/skills検査、隔離実archive install/init |
| REQ-PREP-014-04 | tgz/checksum/日本語手動公開手順/receiptをGit外へ保存し、checksum成功後のみownerが承認済みarchiveを公開する | 納品hash/receipt確認、checksum失敗時publish不可のcommand review |

最小設計（AI承認）: npm標準version toolingをtag/script/lock生成なしで使い、
既存焦点testとguardを再利用する。版/文書更新に人工Redや新機能testを追加しない。
runtime/実GiNZA根拠は不変入力を照合して再利用し、candidateで再実行したと称さない。
Windows受入83003daの55pass/7能力別skipは履歴であり、この候補のnative実行ではない。
main統合/push、新tag、npm/GitHub Release公開、Actions dispatchは今回許可に含まない。
衝突するowner編集やimmutable 0.1.4版を検知した場合は停止してcoordinatorへ報告する。

## 変更 PUB-PREPARE-015（Issue #36 / item70、2026-11-29、AI承認）

所有者の「mainにプッシュして、v0.1.5としてリリースする準備」を根拠に、
公開main `4f0f1a4a7ea5ca70332e574bc7098dc0d98ad193` を祖先に持つ
承認済み候補 `65a97e568bf79348f31a78cf0860ef639f65d196` の太字共通規約を統合する。
Issue #35の完成済み変更と今回の公開準備を分け、過去の仕様・Done・tag・npm版を保全する。

| REQ | 今回の観測可能な受入 | 検証 |
|---|---|---|
| REQ-PREP-015-01 | exact 0.1.5のregistry metadataとremote tagが存在しないことを先に確認する。候補0.1.5/Unreleasedと実latest 0.1.4を英日で区別し、installは@latestのまま | public registry/tag確認、既存skills文書/command検査、意味レビュー |
| REQ-PREP-015-02 | 0.1.4以後の変更だけを記す。write/review共通の日本語太字規約とGit限定ガイドを区別し、既存CLI/3Skill/GiNZA/Windows修正を新機能扱いしない | v0.1.4 source比較、既存太字契約test |
| REQ-PREP-015-03 | 最終commitから単一tgzを作り、既存27-entry allowlist・全bytes・CLI/3Skill/root+Skill MIT/英日READMEをcommit blobまで照合する | TEST-PUB-ARCHIVE、check-package、commit blob照合 |
| REQ-PREP-015-04 | 同一tgzをscripts無効・offline・専用cacheで隔離導入し、local binで両host全Skill bytesと再実行無書込を確認する | 既存npm-init/skills検査、実archive install/init、mtime/inode/bytes照合 |
| REQ-PREP-015-05 | 清潔な実mainへ同じ小branchを安全FFし通常pushする。mainの非競合前進を保ち、競合するowner編集では停止する | main/remote/source SHA一致、clean確認 |
| REQ-PREP-015-06 | tgz/SHA256SUMS/日本語手動公開手順/receipt/entry検証を永続Git外へ保存する。checksum成功&&exact archiveの公開commandは別承認後に限る | 納品照合、coordinator受入 |

最小設計（AI承認）: 標準npm versionをtag/script/lock生成なしで使い、
versionと直接関係する英日文書だけを更新する。配布外ガイドへのREADME参照はGit URLとする。
runtime/API/DB/依存/allowlist変更なし。文書・metadata変更に人工Redや新testは追加しない。
既存焦点package/technical-writing/init/英日検査を使い、全suite/GiNZA/OS matrixは実行しない。
不変runtime/GiNZA/native根拠は出典付きで再利用し、この候補の実行とは称さない。
main統合/pushだけが今回許可され、npm publish/tag作成/GitHub Release公開/
Actions dispatch/認証変更は別承認が必要。元所有者checkoutは変更しない。
新規版collisionなら次版を推測せず停止し、Issue #36/item70の完了受入はcoordinatorへ委ねる。

### PUB-PREPARE-015追加承認（2026-11-29）

coordinatorからの所有者最新指示「npm公開は手動で行います。タグを作成して」
（mail `msg_9e8959a7736b`）により、上記のtag禁止だけを置換する。
確定commitの実archiveと全bytes/両host配置/無書込再実行を確認後、
そのsourceへannotated `v0.1.5` を作成・通常pushする（REQ-PREP-015-07）。
既存tag collisionなら停止し、remote object/peeled SHAとGitHub APIでsource一致を確認する。
文書は準備source/tagあり・npm未公開、latest 0.1.4を区別する。
npm publishは所有者手動のままで実行せず、GitHub Release作成/公開・Actions dispatchも未承認。
final receiptにはtag URL/object/source/main/archive SHAを記録する。旧仕様・旧tagは保全する。
