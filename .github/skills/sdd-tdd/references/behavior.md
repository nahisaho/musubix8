# 振る舞いシナリオと実利用経路の検証

EARS は要件を簡潔に表す形式、Given / When / Then はその要件を具体例で確かめる形式。BDD はTDDや既存のnative test runnerを置き換えない。Gherkin parser、独自runner、ブラウザー自動化を一律に追加せず、対象プロジェクトが持つ適切な実行経路を使う。

## シナリオを正本に置く

`.sdd/specs/<feature>.md` の EARS 要件表を唯一の要件正本として保ち、観測可能な振る舞いの例を同じ文書に追加する。

```markdown
## Behavior scenarios
| Scenario ID | REQ ID | Given | When | Then |
|---|---|---|---|---|
| SCN-CART-01 | REQ-CART-01 | the cart contains an in-stock item | the customer submits the order | the order is confirmed and the item is reserved |
```

- 各要件に安定した `REQ-...`、各シナリオに安定した `SCN-...` を付ける。1つの要件に複数のシナリオを使ってよい。
- Given は必要な初期状態、When は利用者・外部入力による出来事、Then は外から観測できる結果を書く。成功だけでなく境界、拒否、失敗、再試行の例も、要件のリスクと複雑さに応じて含める。
- 既知の要件をシナリオへ言い換えるだけで要件を重複管理しない。未解決の製品意図は成功条件を推測せず解決する。
- `Then` は期待値と副作用を明記する。内部関数の呼出し順や画面のスクリーンショットだけを仕様にしない。

## リスクに応じた反例確認

シナリオを確定する前に、機能の影響と状態遷移を見て、失敗時に利用者・データ・権限へ大きな影響が出る条件を選ぶ。下表は観点の例で、すべてを一律に試すチェックリストではない。該当しない観点は除き、採用した観点と除外理由を仕様レビューで短く記録する。

| 観点 | 反例の例 |
|---|---|
| 入力型・境界 | 文字列の代わりに配列を渡す、上限値の直前・同値・直後 |
| 権限・分離 | 権限のない利用者、別テナントのID、本人による自己承認 |
| 遷移・副作用 | 重複操作、期限切れ後の再実行、後続処理が失敗した場合のロールバック |
| 時刻・容量 | 期限や枠の境界時刻、隣接区間と重複区間、上限ちょうどと超過 |
| 競合・再送 | 同じrevisionからの同時更新、同じ冪等キーで異なる内容を送る |
| 累積状態 | 部分出荷・一部返金・再試行・ページング後の総数と残量 |

反例ごとに Given の永続状態と権限、When の入力と順序、Then の応答・エラー・変更後状態を定める。正例の期待結果を反転するだけでなく、「どの誤実装なら通ってしまうか」を具体的に考える。仕様が曖昧で結果が変わる場合は、成功値を推測せず解決する。

## シナリオを実行可能なテストへ結ぶ

テストは既存プロジェクトの native runner で実行し、可能な限り実際のUI・CLI・APIなど利用者が触れる境界から駆動する。挙動を直接テストできる公開境界がない場合は、最も近い実行可能な層とその制約を記録する。

宣言対応が必要な場合、contract の既存 `links` に `REQ` と `TEST` を記し、テストファイルへ次の marker を置く。

```js
// SDD-TEST: TEST-CART-01
// BDD-TEST: SCN-CART-01 TEST-CART-01
test('Given an in-stock item, when the customer submits the order, then it is confirmed', async () => {
  // Drive the public interface and assert the resulting state.
});
```

シナリオ表を仕様に持つcontractでは、`contract.mjs check` がシナリオ行、marker、REQ/TEST linkの対応を任意に検査できる。契約helperは宣言された対応だけを検査し、テスト実行、テスト名との結合、シナリオの意味的妥当性、期待値の正しさは保証しない。markerのない既存contractは従来どおり使える。BDD scenarioのmarkerや仕様内のテストIDは対応付けの情報であり、それ自体は実行成功の証拠ではない。

Red/Greenはnative runnerで実 assertionを確かめるTDDの手順として続ける。**Redとして採用する失敗は、対象要件の期待値を比較するassertionまで実行され、そのassertionが失敗したことを確認する。** 失敗したテスト名に加えて、最初の失敗位置・期待値・実際値を読む。初期データ準備、認証、接続、import/buildなどのsetupで止まった場合は業務要件のRedではない。setupだけの正常系を先に実行して準備条件を確かめるか、未実装機能のassertionに到達する最小fixtureへ分離し、対象テストを再実行する。aggregate suiteが複数テストで失敗した場合は、焦点テストも実行する。テスト名フィルターを使う場合は対象0件でないことも確認する。BDD scenarioのmarker、仕様内のテストID、test discovery、assertion failureの総数だけでは、対象のassertionまで到達した証拠にならない。

シナリオを実行したcommand・exit・skip・結果を読み、必要な検証を既存の [`verification`](verification.md) manifest/currentに記録する。手動レポートにはRed対象のREQ/SCN/TEST、実行した焦点コマンド、実際に失敗したassertionと期待値・実際値を記す。記録helperはassertion本文との対応を機械判定しない。未実施・失敗・skip・staleは成功としない。

シナリオ単位の状態を一覧したい場合は、既存manifestへ任意の `scenarios` 配列を追加し、各 `SCN-...` を実際に実行する `checks` IDへ結ぶ。実行結果にも実際に検証した `scenarios` を記録し、対応を変更したら影響するチェックを再実行する。Node.js の名前フィルターを使う場合は、必須テスト名を宣言してレポートと照合すると、対象0件での誤通過を防げる。例と `pass` / `fail` / `stale` / `unverified` の判定規則は [verification guide](verification.md#current-と監査を分ける小さな機械的照合) を参照する。これは宣言と実行記録の照合であり、仕様からの自動発見や、テスト・ブラウザ操作がシナリオを完全に覆うことの証明ではない。

## 実アプリを検証する手順

対象プロジェクトの実行可能な手順を調べ、既存の Playwright/Cypress、HTTP harness、CLI PTY、またはnative testを優先する。検証手順自身を初めて作るときは、次の全工程を実際に一度実施し、未確認の項目を明記する。

1. **Launch**: プロジェクトの文書に沿って起動する。空の検証用データから使える状態までのmigration/seed、port、environment、認証、停止方法を記す。CLI/TUIは各実行で分離したsessionを使う。
2. **Doctor**: 起動したinstanceのprocess・build/version・port ownership・authなどをread-onlyで確かめ、操作可能な状態か確認する。予期しない挙動の後は再確認し、壊れたUI stateなら既知状態へ戻すかinstanceを再起動する。
3. **Drive**: 指定したREQ/SCNを、安定したroute・ARIA・data attribute・promptなどを使い、利用者の実経路から操作する。内部state setterやtest-only endpointを製品動作の代用にしない。
4. **Evidence**: 実行した操作と結果を一緒に残す。画面/API応答だけでなく、必要なファイル・DB row・messageなどの副作用も確認する。証跡は `.sdd/verification/<feature>/` の宣言入力・current checkへ対応付け、必要なら安全なartifact pathも結果に記録する。
5. **Cleanup**: 作成したprocess・scratch data・port利用を終了し、テスト用状態を片付ける。自分が起動した具体的なprocess/sessionだけを止め、process名による一括killをしない。証跡はcleanup後も存在することを確認し、削除しない。

操作を始める前に二つのinstanceが同じport・data directory・account・外部資源を共有しないか確認する。分離できない場合は並行操作を拒否するか直列化する。失敗した試行もcleanupし、証拠を消さない。

## ブラウザーでの確認

画面の受入が必要な場合だけ、既存のブラウザーツールを使う。利用不可なら未確認として記録し、HTTP応答やソースの確認を画面操作の成功にしない。ツールや依存の追加を一律に要求しない。

1. 起動とreadinessを確認し、対象の画面幅・初期データ・利用者を明らかにする。ページを開き、対象となる操作可能な要素と現在の状態を観察してから操作する。
2. 取得した表示・アクセシビリティ情報からroleやラベルなど安定した対象を選び、入力・送信・結果と必要な副作用を確認する。画面遷移や大きな更新後は状態と対象を取り直し、古い要素参照を使わない。
3. 要件とリスクに応じて空・読み込み・エラー、狭い画面、キーボードとフォーカスも確認する。待機は操作に必要な要素や結果などの条件を使い、固定待ちや常時通信する画面でのnetwork idleを万能な準備完了条件にしない。
4. 失敗時は画面と必要なconsole・network情報を確認する。操作と結果、対象環境、未確認事項を残し、スクリーンショットやログに認証情報・個人情報が含まれないよう扱う。画像だけで操作・副作用やアクセシビリティ全体を確認したと主張しない。自分が作ったブラウザー・プロセス・データだけを片付ける。

## 機能マップと保守

複数のuser journeyがあるアプリでは、検証Skillの `features/README.md` と機能ごとの短いfeature mapを維持する。mapには機能の利用者視点の説明、到達前提、入口、主要手順、確認する可視結果・副作用、関連REQ/SCNを記す。mapは仕様の複製ではなく、正本と実行方法への索引にする。

機能追加・変更では、影響するmapとscenarioだけを更新し、無関係な全経路を毎回機械的に再実行しない。明示的な保守レビューでは、全map項目についてソース上の入口と実際の利用経路を照合する。差分を次のように分けて報告する。

- **仕様/feature-map drift**: 文書の経路または期待結果が実装と違う。
- **verification gap**: 機能は動くが、手順が実行・観測できない。
- **product defect**: 受入条件に反する実際の挙動。検証手順の変更で隠さない。
- **blocked/unverified**: 認証、権限、OS、外部状態、起動不能などで試せていない。

起動状態の判定に失敗した場合、操作を続けず原因を調べる。手順の誤りを直したら、影響した起動・操作・cleanupを再実行して確認する。feature mapにない前提や失敗は追記し、通らないシナリオを成功にするために期待値を弱めない。
