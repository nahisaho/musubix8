# 開発デモ

## 3言語の新規開発デモ

機能の唯一の正本は [discount](../.sdd/specs/discount.md)。目的・範囲・仮定・設計・AI承認・安定REQと各言語テストの対応はそこに集約する。条件をこの文書で再定義しない。

| 言語 | 実装・テストへの入口 | 正本のテストID |
|---|---|---|
| TypeScript/Node.js | [discount.ts](typescript/discount.ts)、[discount.test.mjs](typescript/discount.test.mjs) | TEST-DISCOUNT-TS-001 |
| Python | [discount.py](python/discount.py)、[test_discount.py](python/test_discount.py) | TEST-DISCOUNT-PY-001 |
| Rust | [src/lib.rs](rust/src/lib.rs) | TEST-DISCOUNT-RS-001 |

実際の Red/Green と再現コマンドは [musubix7 での実行記録](https://github.com/nahisaho/musubix7/blob/v0.1.8/docs/verification.md)、musubix8 での進め方は [アプリケーション開発手順書](../docs/application-development-guide-ja.md) を参照する。正本は元の実行後の補完であり、現在の成功テストを新たな Red として扱わない。

## ショッピングサイトの実演

[musubix7 の日本語AI Codingガイド](https://github.com/nahisaho/musubix7/blob/v0.1.8/docs/ai-coding-guide-ja.md)の
[実行可能なcompanion](shopping-site/)です。
料金・在庫・注文原子性・冪等性の正本は
[shopping-site.md](shopping-site/.sdd/specs/shopping-site.md)に集約します。
source、node:test、HTML/CSS/JS、実HTTP script、実演時の途中状態を含み、
依存・cache・実データ・私有ログは含みません。起動・Red/Green再演・制限はガイドを参照してください。

## Orca Bot経由のアプリ開発

[musubix7 の日本語手順書](https://github.com/nahisaho/musubix7/blob/v0.1.8/docs/orca-bot-app-development-guide-ja.md)と
[ローカルタスクボード](orca-task-board/)です。
Botからの実委譲と、別のfresh projectで直接Copilot CLIを使った独立実行を比較します。
共通基本要件の受入とBot側の完成後変更を区別し、Node標準機能だけの実行例、
仕様・Done・公開用証跡要約を収録しています。
