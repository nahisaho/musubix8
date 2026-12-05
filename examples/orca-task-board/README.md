# ローカルタスクボード

[musubix7 の Orca Bot経由の日本語開発手順書](https://github.com/nahisaho/musubix7/blob/v0.1.8/docs/orca-bot-app-development-guide-ja.md)の実行可能な教材です。
Botから委譲されたworkerが新規開発した実装を収録しています。
既存アプリのコピーではなく、Node標準機能だけで作りました。
musubix7は開発手順のSkillとして使い、アプリのruntimeには使いません。

Node.js 22以上を想定し、実測はLinux/Node.js v24.22.1です。依存installなしで、このディレクトリから実行できます。

```sh
npm test
npm start
```

表示された127.0.0.1のURLをブラウザで開きます。OSが空きportを選びます。
停止はCtrl+C。作成・進行・絞込・表示件数を確認できます。
タイトルは前後の空白を除いて1～80 Unicode code pointsです。内部の空白は保持します。
同じ保存先で再起動するとID・タイトル・状態を復元します。

既定の保存先は、このディレクトリのtasks.jsonです。別の保存先・portを選ぶPOSIX例：

```sh
BOARD_FILE=/absolute/path/to/lesson.json PORT=0 npm start
```

保存先の親ディレクトリは事前に用意してください。
ファイル欠落だけを初期状態とし、壊れたJSON/schema・I/O失敗は明示エラーにします。
不正なファイルは削除せず別途保全して調べてください。
保存失敗時に残るtasks.json.tmpは成功した保存ではありません。

正本は [.sdd/specs/task-board.md](.sdd/specs/task-board.md)、
実結果は [.sdd/done.md](.sdd/done.md)と[公開用証跡要約](execution.md)です。
成功済みコードのnpm testは回帰確認であり、過去のRedの再実行ではありません。
表示件数の実ブラウザRed/Greenは外部証跡へ保存し、通常npm testの7件とは区別します。

単一利用者・単一プロセス・教材用データ限定です。認証、multi-writer、電源断時の完全durability、
商用運用、外部サービス、デプロイは扱いません。loopbackは同じ機械の他プロセスからのアクセスを防ぎません。
