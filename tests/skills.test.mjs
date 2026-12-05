import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { installSkill } from '../.github/skills/sdd-tdd/scripts/install.mjs';
import { checkManifest, snapshot } from '../.github/skills/sdd-tdd/scripts/evidence.mjs';
import { fencedBlocks, requireSymlinks, skillHeader } from './helpers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, '.github', 'skills', 'sdd-tdd');

function verifySkill(dir, name = 'sdd-tdd', hasReferences = true) {
  const text = readFileSync(join(dir, 'SKILL.md'), 'utf8');
  skillHeader(text, name);
  const docs = [join(dir, 'SKILL.md'), ...(hasReferences ?
    readdirSync(join(dir, 'references')).map((f) => join(dir, 'references', f)) : [])];
  for (const doc of docs) {
    for (const match of readFileSync(doc, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      if (!/^(?:https?:|#)/.test(match[1])) {
        assert.ok(existsSync(resolve(dirname(doc), match[1].split('#')[0])), `${doc}: ${match[1]}`);
      }
    }
  }
}

test('REQ-INIT-006: メタデータと相対参照が有効', () => verifySkill(skill));

// SDD-TEST: TEST-BDD-DOCS
// BDD-TEST: SCN-BDD-003 TEST-BDD-DOCS
// BDD-TEST: SCN-BDD-004 TEST-BDD-DOCS
// BDD-TEST: SCN-BDD-005 TEST-BDD-DOCS
// BDD-TEST: SCN-BDD-006 TEST-BDD-DOCS
test('REQ-BDD-001/003/004: scenario authoring, native execution, and real-path verification guidance are explicit', () => {
  const entry = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  const interview = readFileSync(join(skill, 'references/interview.md'), 'utf8');
  const contracts = readFileSync(join(skill, 'references/contracts.md'), 'utf8');
  const workflow = readFileSync(join(skill, 'references/workflow.md'), 'utf8');
  const behavior = readFileSync(join(skill, 'references/behavior.md'), 'utf8');
  const spec = readFileSync(join(root, '.sdd/specs/bdd-acceptance.md'), 'utf8');
  const verification = readFileSync(join(skill, 'references/verification.md'), 'utf8');

  assert.match(entry, /BDD\/TDD/);
  assert.match(entry, /REQ → SCN → TEST/);
  assert.match(entry, /対象assertionに到達したRed/);
  assert.match(interview, /Given \/ When \/ Then/);
  assert.match(interview, /Scenario ID \| REQ ID \| Given \| When \| Then/);
  assert.match(contracts, /BDD-TEST: SCN-FEATURE-01 TEST-FEATURE-01/);
  assert.match(workflow, /公開境界の受入実行が外側のBDD/);
  assert.match(behavior, /## 実アプリを検証する手順/);
  for (const step of ['Launch', 'Doctor', 'Drive', 'Evidence', 'Cleanup', 'feature map']) {
    assert.ok(behavior.includes(step), `behavior guide missing ${step}`);
  }
  assert.match(behavior, /marker.*実行成功の証拠ではない/);
  assert.match(behavior, /SCN.*checks/);
  assert.match(behavior, /`pass` \/ `fail` \/ `stale` \/ `unverified`/);
  assert.match(behavior, /副作用/);
  assert.match(behavior, /保守レビュー/);
  assert.match(behavior, /## リスクに応じた反例確認/);
  for (const risk of ['入力型・境界', '権限・分離', '遷移・副作用', '競合・再送', '累積状態']) {
    assert.ok(behavior.includes(risk), `behavior guide missing risk check ${risk}`);
  }
  assert.match(behavior, /最初の失敗位置・期待値・実際値/);
  assert.match(behavior, /assertion failureの総数だけでは/);
  assert.match(verification, /p50\/p95/);
  assert.match(verification, /閾値のない性能計測は比較用の観測値/);
  for (const id of ['SCN-BDD-001', 'SCN-BDD-002', 'SCN-BDD-003', 'SCN-BDD-004', 'SCN-BDD-005', 'SCN-BDD-006']) {
    assert.ok(spec.includes(id), `BDD specification missing scenario ${id}`);
  }
  for (const file of ['README.md', 'README-ja.md']) {
    assert.match(readFileSync(join(root, file), 'utf8'), /references\/behavior\.md/);
  }
});

// SDD-TEST: TEST-BDD-EVIDENCE-DOCS
// BDD-TEST: SCN-BDD-006 TEST-BDD-EVIDENCE-DOCS
test('REQ-BDD-005: evidence guide documents optional scenario mapping and status semantics', () => {
  const verification = readFileSync(join(skill, 'references/verification.md'), 'utf8');
  const helpers = readFileSync(join(skill, 'references/helpers.md'), 'utf8');
  assert.match(verification, /"scenarios":\s*\[\{"id":"SCN-CART-01","checks":\["scenario"\]\}\]/);
  for (const status of ['pass', 'fail', 'stale', 'unverified']) assert.ok(verification.includes(status), status);
  assert.match(helpers, /同一の対象テストと同一command/);
  assert.match(helpers, /Red.*Green/);
  assert.match(helpers, /ログ/);
});

test('Issue #37: Skills require EARS requirement sentences and state that the optional check is form-only', () => {
  const sdd = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  const interview = readFileSync(join(skill, 'references/interview.md'), 'utf8');
  assert.match(sdd, /1要件1ID.*EARS/);
  assert.match(interview, /REQ ID \| EARS要件 \| 受入条件と反例 \| テスト/);
  for (const pattern of ['常時', 'イベント駆動', '状態駆動', '異常系', 'オプション']) assert.ok(interview.includes(pattern), pattern);
  assert.match(interview, /規格化された文法ではない/);
  assert.match(interview, /既定のワークフローでは EARS の構文を機械的に検査しない/);
  assert.match(interview, /形に沿うかだけを検査/);
  assert.match(interview, /完全・正しいことを意味しない/);
  const helpers = readFileSync(join(skill, 'references/helpers.md'), 'utf8');
  assert.match(helpers, /gate ではなく任意/);
  assert.match(helpers, /検査するのは文の形だけで、完全・正しさ・目的適合は検査しない/);
  assert.match(helpers, /EARS 規格の validator ではなく/);
  const extraction = readFileSync(join(root, '.github/skills/existing-code-requirements/SKILL.md'), 'utf8');
  assert.match(extraction, /EARS.*未知.*残す/);
  assert.match(extraction, /推測で補わない/);
});

const extractionSkill = join(root, '.github', 'skills', 'existing-code-requirements');
const writingSkill = join(root, '.github', 'skills', 'technical-writing');

// SDD-TEST: TEST-TW-BOLD-WRITE
test('REQ-TW-08: Japanese bold authoring defines outside ASCII spacing and boundary examples', () => {
  verifySkill(writingSkill, 'technical-writing');
  const entry = readFileSync(join(writingSkill, 'SKILL.md'), 'utf8');
  const write = entry.split('## write:')[1].split('## review:')[0];
  assert.match(write, /日本語Markdownの太字.*共通規約/);
  for (const rule of [
    /区切りの外側.*U\+0020.*1個/,
    /区切りと強調する文字自体は隣接/,
    /行頭・行末.*既存の空白・改行.*見出し・リスト/,
    /内側.*空白.*escape.*全角空白/,
    /renderer.*句読点/,
    /すべてのMarkdown実装.*断定しない/,
  ]) assert.match(entry, rule);
  const usage = readFileSync(join(writingSkill, 'references/usage.md'), 'utf8');
  for (const example of [
    'これは **重要な条件** です。', 'これは**重要な条件**です。',
    '**重要な条件** です。', 'これは **重要な条件**',
    '# **重要な条件**', '- **重要な条件**',
    '** 重要な条件 **', '\\*\\*重要な条件\\*\\*',
  ]) assert.ok(usage.includes(example), `missing spacing example: ${example}`);
});

// SDD-TEST: TEST-TW-BOLD-REVIEW
test('REQ-TW-08: review proposes minimal rendering corrections without changing protected text', () => {
  const entry = readFileSync(join(writingSkill, 'SKILL.md'), 'utf8');
  const review = entry.split('## review:')[1].split('## 完了')[0];
  assert.match(review, /日本語Markdownの太字.*共通規約.*spacing.*rendering/);
  assert.match(review, /最小修正案.*既存の指摘形式/);
  assert.match(review, /GiNZA.*判定結果.*しない/);
  assert.match(review, /既定は提案のみ.*明示的な編集指示/);
  for (const protectedScope of [
    'inline/fenced code', '原文どおりの引用', '識別子/URL',
    'ユーザー指定の保護領域', '一括置換しない', '引用元の文字列を黙って変更しない',
  ]) assert.ok(entry.includes(protectedScope), `missing protection: ${protectedScope}`);
});

// SDD-TEST: TEST-WIN-TEXT
test('Skill frontmatter accepts LF/CRLF and still rejects malformed headers', () => {
  for (const name of ['sdd-tdd', 'existing-code-requirements', 'technical-writing']) {
    const text = readFileSync(join(root, '.github/skills', name, 'SKILL.md'), 'utf8');
    for (const ending of ['\n', '\r\n']) {
      const input = text.replace(/\r?\n/g, ending);
      skillHeader(input, name);
      assert.throws(() => skillHeader(input.replace('description: ', 'missing: '), name));
      assert.throws(() => skillHeader(input.replace(/description: [^\r\n]+/, 'description: '), name));
      assert.throws(() => skillHeader(input, 'wrong-name'));
    }
  }
});

// SDD-TEST: TEST-ECR-ENTRY
test('REQ-ECR: independent optional Skill and protected host installation are discoverable', () => {
  verifySkill(extractionSkill, 'existing-code-requirements', false);
  for (const [file, boundaries] of [
    ['README.md', [/sdd-tdd-only/, /not an automatic preprocessing step/,
      /no force option or automatic overwrite/, /with specifications, tests, and Done records/]],
    ['README-ja.md', [/sdd-tdd専用/, /自動前処理ではありません/,
      /forceや自動上書きはありません/, /仕様・テスト・完了記録を持つ/]],
  ]) {
    const readme = readFileSync(join(root, file), 'utf8');
    for (const text of ['.github/skills/existing-code-requirements', '.claude/skills/existing-code-requirements']) {
      assert.ok(readme.includes(text), `${file} missing installation destination: ${text}`);
    }
    for (const boundary of boundaries) assert.match(readme, boundary, `${file} missing safety boundary`);
  }
});

function verifyInstallationCommands(documents) {
  const commands = documents.map((text) => fencedBlocks(text, 'sh'));
  for (const blocks of commands) {
    assert.equal(blocks.length, 3, 'all three documented installation/usage shell blocks are required');
    assert.ok(blocks.every((block) => block.trim().length > 0), 'shell blocks must not be empty');
  }
  assert.deepEqual(commands[0], commands[1]);
}

test('bilingual READMEs keep installation commands equivalent and local links resolvable', () => {
  const documents = ['README.md', 'README-ja.md'].map((file) => readFileSync(join(root, file), 'utf8'));
  verifyInstallationCommands(documents);
  assert.match(documents[0], /\]\(README-ja\.md\)/);
  assert.match(documents[1], /\]\(README\.md\)/);
  for (const text of documents) {
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (!/^(?:https?:|#)/.test(match[1])) {
        assert.ok(existsSync(resolve(root, match[1].split('#')[0])), `README link missing: ${match[1]}`);
      }
    }
  }
});

test('bilingual command extraction accepts LF/CRLF, rejecting empty and mismatched blocks', () => {
  const documents = ['README.md', 'README-ja.md'].map((file) => readFileSync(join(root, file), 'utf8'));
  verifyInstallationCommands(documents.map((text, index) => text.replace(/\r?\n/g, index ? '\r\n' : '\n')));
  for (const ending of ['\n', '\r\n']) {
    const inputs = documents.map((text) => text.replace(/\r?\n/g, ending));
    verifyInstallationCommands(inputs);
    assert.throws(() => verifyInstallationCommands(['', '']), /blocks are required/);
    assert.throws(() => verifyInstallationCommands(inputs.map((text) => text.replace(/```sh/g, '```text'))));
    assert.throws(() => verifyInstallationCommands([inputs[0], inputs[1].replace('npm install', 'npm uninstall')]));
    assert.throws(() => verifyInstallationCommands(inputs.map((text) =>
      text.replace(/(```sh\r?\n)[\s\S]*?(\r?\n```)/, '$1$2'))), /must not be empty/);
  }
});

// SDD-TEST: TEST-ECR-EVIDENCE
test('REQ-ECR: bounded reading and classified traceable evidence are explicit', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.match(readme, /existing-code-requirements/, 'Skill must be exposed before evidence review');
  const entry = readFileSync(join(extractionSkill, 'SKILL.md'), 'utf8');
  for (const text of ['対象root', '機能', '入口', '除外', '出力先', '読取予算', 'native',
    '観測事実', '推定意図', '未知', '要求された将来状態', 'path:line', 'symbol', 'test',
    '未実行', '失敗', 'skip', '時点', '鮮度', '業務要件', '全repo', '全履歴']) {
    assert.ok(entry.includes(text), `Skill missing evidence boundary: ${text}`);
  }
});

// SDD-TEST: TEST-ECR-SAFETY
test('REQ-ECR: partial blockers preserve existing output and prohibit implicit source refactoring', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.match(readme, /existing-code-requirements/, 'Skill must be exposed before safety review');
  const entry = readFileSync(join(extractionSkill, 'SKILL.md'), 'utf8');
  for (const text of ['既存正本', '限定差分', 'ID', 'ユーザー編集', 'ドラフト', '矛盾',
    '競合', 'アクセス不能', '予算不足', '該当', '共通部分', 'source/test/config',
    '実装Done', '業務承認', '自動適格化', '明示依頼', 'sdd-tdd']) {
    assert.ok(entry.includes(text), `Skill missing safety boundary: ${text}`);
  }
});

// SDD-TEST: TEST-ECR-REFACTOR-CONTRACT
test('REQ-ECR-refactor: explicit opt-in defines preservation and actual Green baseline before changes', () => {
  const entry = readFileSync(join(extractionSkill, 'SKILL.md'), 'utf8');
  assert.match(entry, /## 5\. 明示指示時だけの限定refactor/);
  for (const text of ['変更してよい範囲', '外部挙動', 'API', 'データ', '設定',
    'Green baseline', '同じテスト', 'characterization', '人工Red', 'path:line',
    '新Skill内の限定refactor契約', '完成記録']) {
    assert.ok(entry.includes(text), `Skill missing opt-in preservation contract: ${text}`);
  }
  for (const [file, optIn] of [
    ['README.md', /Refactoring requires a separate explicit instruction/],
    ['README-ja.md', /明示指示がある場合だけ/],
  ]) {
    const readme = readFileSync(join(root, file), 'utf8');
    assert.match(readme, optIn);
    assert.doesNotMatch(readme, /所有者回答は未確定/);
  }
});

// SDD-TEST: TEST-ECR-REFACTOR-STOP
test('REQ-ECR-refactor: unsafe baseline stops changes and never repairs contradictory behavior implicitly', () => {
  const entry = readFileSync(join(extractionSkill, 'SKILL.md'), 'utf8');
  assert.match(entry, /## 5\. 明示指示時だけの限定refactor/);
  for (const text of ['既定の文書作成', '失敗・欠落・skip・実行不能', '変更しない',
    '矛盾', 'bugfix', 'feature', 'test期待', '検証準備', '重い環境導入',
    'ユーザー編集', '鮮度', '旧根拠']) {
    assert.ok(entry.includes(text), `Skill missing opt-in stop condition: ${text}`);
  }
  assert.doesNotMatch(entry, /refactor分岐はこのSkillには含めない/);
});

// SDD-TEST: TEST-PRINCIPLES-START
// SDD-TEST: TEST-PRINCIPLES-DESIGN
// SDD-TEST: TEST-PRINCIPLES-IMPLEMENT
// SDD-TEST: TEST-PRINCIPLES-ACCEPT
test('REQ-PRINCIPLES: 実行段階の判断を共通Skillから参照できる', () => {
  const entry = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  const interview = readFileSync(join(skill, 'references', 'interview.md'), 'utf8');
  const workflow = readFileSync(join(skill, 'references', 'workflow.md'), 'utf8');
  assert.match(entry, /成功条件と確認方法/);
  assert.match(interview, /未回答の部分を実装しない/);
  assert.match(workflow, /トレードオフ/);
  assert.match(workflow, /無関係な変更/);
  assert.match(workflow, /失敗・未確認/);
});

function orcaExamples(guide = readFileSync(join(skill, 'references', 'orca-handoff.md'), 'utf8')) {
  const entry = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  assert.match(entry, /\]\(references\/orca-handoff\.md\)/, 'optional profile must be discoverable');
  const examples = fencedBlocks(guide, 'json').map((block) => JSON.parse(block));
  assert.equal(examples.length, 2, 'one thin handoff and one receipt, not a new execution schema');
  return { guide, handoff: examples[0], receipt: examples[1] };
}

test('JSON handoff fences accept LF/CRLF but reject missing or malformed examples', () => {
  const guide = readFileSync(join(skill, 'references', 'orca-handoff.md'), 'utf8');
  for (const ending of ['\n', '\r\n']) {
    const input = guide.replace(/\r?\n/g, ending);
    assert.ok(orcaExamples(input).handoff.requestId);
    assert.throws(() => orcaExamples(input.replace(/```json/g, '```text')));
    assert.throws(() => orcaExamples(input.replace(/(```json\r?\n)/, '$1{"broken":')));
  }
});

// SDD-TEST: TEST-ORCA-PROFILE
test('REQ-ORCA: optional Japanese profile exposes reference-only handoff and separate observations', () => {
  const { guide, handoff, receipt } = orcaExamples();
  for (const key of ['requestId', 'revision', 'taskId', 'dispatchId', 'itemId', 'root',
    'source', 'specRefs', 'acceptanceRefs', 'operations', 'roles', 'notify', 'artifacts']) {
    assert.ok(Object.hasOwn(handoff, key), `handoff missing ${key}`);
  }
  assert.ok(handoff.specRefs.length > 0 && handoff.acceptanceRefs.length > 0);
  assert.ok(!Object.hasOwn(handoff, 'specification'), 'reference the source, do not copy it');
  assert.notDeepEqual(handoff.roles.implementation, handoff.roles.compatibilityOnly);
  assert.ok(Object.hasOwn(receipt, 'inputSnapshot'));
  assert.ok(Object.hasOwn(receipt, 'commit'));
  assert.ok(Object.hasOwn(receipt, 'requiredResults'));
  assert.ok(Object.hasOwn(receipt, 'limitations'));
  for (const text of ['unknown', 'ACP', 'terminal-only', 'worker_done', 'revision',
    '実行中', '通知待ち', '受入中', 'blocked', '共有global/auth', 'dogfood', '真正性']) {
    assert.ok(guide.includes(text), `guide missing boundary ${text}`);
  }
});

// SDD-TEST: TEST-ORCA-ACCEPT
test('REQ-ORCA: receipt evidence reference reuses current gate, rejecting incomplete, missing and stale (synthetic)', (t) => {
  const { receipt } = orcaExamples();
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-orca-receipt-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const manifestPath = receipt.requiredResults.evidenceManifest;
  const manifestDir = dirname(join(temp, manifestPath));
  mkdirSync(join(manifestDir, 'current'), { recursive: true });
  writeFileSync(join(temp, 'input.md'), 'current request revision 2');
  const check = { id: 'focused', command: 'node --test tests/focused.test.mjs', inputs: ['input.md'] };
  writeFileSync(join(temp, manifestPath), JSON.stringify({ checks: [check] }));
  const current = join(manifestDir, 'current', 'focused.json');
  assert.equal(checkManifest(temp, manifestPath).ok, false, 'a successful prose receipt is not evidence');
  const pass = { id: check.id, command: check.command, status: 'pass', executed: true,
    exitCode: 0, skipped: 0, inputs: snapshot(temp, check.inputs) };
  writeFileSync(current, JSON.stringify(pass));
  assert.equal(checkManifest(temp, manifestPath).ok, true);
  for (const incomplete of [
    { status: 'incomplete', executed: false },
    { exitCode: 1 }, { skipped: 1 }, { command: 'old command' }, { inputs: {} },
  ]) {
    writeFileSync(current, JSON.stringify({ ...pass, ...incomplete }));
    assert.equal(checkManifest(temp, manifestPath).ok, false);
  }
  writeFileSync(current, JSON.stringify(pass));
  writeFileSync(join(temp, 'input.md'), 'new instruction revision 3');
  assert.equal(checkManifest(temp, manifestPath).ok, false, 'same commit does not imply fresh input');
});

// SDD-TEST: TEST-ORCA-INSTALL
test('REQ-ORCA: existing installer carries optional profile to both hosts and protects local edits', (t) => {
  const { handoff } = orcaExamples();
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-orca-install-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const options = { mode: 'copy', identity: handoff.source.identity };
  assert.equal(installSkill(skill, temp, options).ok, true);
  assert.deepEqual(readdirSync(temp), [], 'preview writes nothing');
  assert.equal(installSkill(skill, temp, { ...options, apply: true }).ok, true);
  const ref = 'references/orca-handoff.md';
  for (const host of ['.github', '.claude']) {
    const installed = join(temp, host, 'skills', 'sdd-tdd');
    verifySkill(installed);
    assert.deepEqual(readFileSync(join(installed, ref)), readFileSync(join(skill, ref)));
  }
  const edited = join(temp, '.github', 'skills', 'sdd-tdd', ref);
  writeFileSync(edited, 'local profile edit');
  assert.equal(installSkill(skill, temp, { ...options, apply: true }).ok, false);
  assert.equal(readFileSync(edited, 'utf8'), 'local profile edit');
});

test('REQ-INIT-006: Claude 用コピーも同じ本体と helper を使える', (t) => {
  const rootCopy = mkdtempSync(join(tmpdir(), 'musubix7-skill-'));
  t.after(() => rmSync(rootCopy, { recursive: true, force: true }));
  const copy = join(rootCopy, '.claude', 'skills', 'sdd-tdd');
  cpSync(skill, copy, { recursive: true });
  verifySkill(copy);
  assert.deepEqual(readFileSync(join(copy, 'SKILL.md')), readFileSync(join(skill, 'SKILL.md')));
  const run = spawnSync(process.execPath, [join(copy, 'scripts', 'evidence.mjs'), 'snapshot', 'SKILL.md'], {
    cwd: copy, encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(JSON.parse(run.stdout)['SKILL.md'], /^[a-f0-9]{64}$/);
});

// SDD-TEST: TEST-HARD-INSTALL
test('REQ-HARD-04: preview no writes, safe copy/link update and edits protected', async (t) => {
  for (const mode of ['copy', 'link']) {
    await t.test(mode, (t) => {
      const temp = mkdtempSync(join(tmpdir(), 'musubix7-install space-'));
      t.after(() => rmSync(temp, { recursive: true, force: true }));
      if (mode === 'link' && !requireSymlinks(t, temp, ['dir'])) return;
      const source = join(temp, 'source skill');
      mkdirSync(source);
      writeFileSync(join(source, 'SKILL.md'), 'version one');
      const target = join(temp, mode);
      mkdirSync(target);
      const options = { mode, identity: 'sha-one' };
      const preview = installSkill(source, target, options);
      assert.equal(preview.ok, true);
      assert.deepEqual(readdirSync(target), [], 'preview writes nothing');
      assert.equal(installSkill(source, target, { ...options, apply: true }).ok, true);
      const copilot = join(target, '.github/skills/sdd-tdd/SKILL.md');
      const claude = join(target, '.claude/skills/sdd-tdd/SKILL.md');
      assert.ok(existsSync(copilot), 'apply must install Copilot Skill');
      assert.equal(readFileSync(copilot, 'utf8'), 'version one');
      assert.equal(readFileSync(claude, 'utf8'), 'version one');
      assert.equal(lstatSync(dirname(claude)).isSymbolicLink(), mode === 'link');
      writeFileSync(join(source, 'SKILL.md'), 'version two');
      assert.equal(installSkill(source, target, { ...options, identity: 'sha-two' }).ok, true);
      assert.equal(readFileSync(copilot, 'utf8'), 'version one', 'preview does not update');
      assert.equal(installSkill(source, target, { ...options, identity: 'sha-two', apply: true }).ok, true);
      assert.equal(readFileSync(claude, 'utf8'), 'version two');
      writeFileSync(copilot, 'local edit');
      assert.equal(installSkill(source, target, { ...options, apply: true }).ok, false);
      assert.equal(readFileSync(copilot, 'utf8'), 'local edit');
    });
  }
});

test('REQ-HARD-04: unknown link baseline requires adoption and unsafe directory links are refused', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-install links-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  if (!requireSymlinks(t, temp, ['dir'])) return;
  const source = join(temp, 'source');
  mkdirSync(source);
  writeFileSync(join(source, 'SKILL.md'), 'version one');
  const manual = join(temp, 'manual');
  mkdirSync(join(manual, '.github/skills'), { recursive: true });
  mkdirSync(join(manual, '.claude/skills'), { recursive: true });
  cpSync(source, join(manual, '.github/skills/sdd-tdd'), { recursive: true });
  symlinkSync('../../.github/skills/sdd-tdd', join(manual, '.claude/skills/sdd-tdd'), 'dir');
  const opts = { mode: 'link', identity: 'manual-verified' };
  const unknownPreview = installSkill(source, manual, opts);
  assert.match(unknownPreview.issues.join(), /unknown baseline/);
  assert.ok(unknownPreview.differences?.some((d) => d.status === 'unchanged'),
    'protected unknown preview must still show proposed file comparison');
  assert.equal(installSkill(source, manual, { ...opts, apply: true }).ok, false);
  assert.equal(installSkill(source, manual, { ...opts, adopt: true, apply: true }).ok, true);
  const outside = join(temp, 'outside');
  mkdirSync(outside);
  const unsafe = join(temp, 'unsafe');
  mkdirSync(unsafe);
  symlinkSync(outside, join(unsafe, '.github'), 'dir');
  assert.equal(installSkill(source, unsafe, { ...opts, apply: true }).ok, false);
  assert.deepEqual(readdirSync(outside), []);
});

test('REQ-HARD-04: source file symlinks are refused', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-install file-link-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  if (!requireSymlinks(t, temp, ['file'])) return;
  const source = join(temp, 'source');
  const target = join(temp, 'target');
  mkdirSync(source);
  mkdirSync(target);
  writeFileSync(join(source, 'SKILL.md'), 'version one');
  symlinkSync(join(source, 'SKILL.md'), join(source, 'external-link'), 'file');
  assert.equal(installSkill(source, target, { mode: 'copy', apply: true }).ok, false);
  assert.deepEqual(readdirSync(target), []);
});

test('Issue #45: autonomy reference is linked, bounded, and gives sub-agents no approval authority', () => {
  const sdd = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  assert.match(sdd, /\]\(references\/autonomy\.md\)/, 'autonomy reference must be discoverable from SKILL.md');
  const hosts = readFileSync(join(skill, 'references', 'hosts.md'), 'utf8');
  assert.match(hosts, /\]\(autonomy\.md\)/, 'hosts.md must point to the delegation procedure');
  const guide = readFileSync(join(skill, 'references', 'autonomy.md'), 'utf8');
  for (const [pattern, why] of [
    [/## 自走プロファイル/, 'autonomy profile'],
    [/## サブエージェント委譲手順/, 'delegation procedure'],
    [/停止条件[\s\S]*公開[\s\S]*破壊的/, 'stop conditions'],
    [/同じ失敗への修正は最大2回/, '2-attempt limit'],
    [/AI承認/, 'AI approval wording'],
    [/報告は主張として扱い[\s\S]*親が(?:自分で)?独立に検証/, 'parent verifies independently'],
    [/サブエージェントに[^。]*(?:公開|push|tag|release)[^。]*承認[^。]*させない|サブエージェントは[^。]*承認[^。]*代行しない/, 'no approval or publish by sub-agents'],
    [/Orca は任意/, 'Orca optional'],
    [/daemon[^。]*scheduler[^。]*(?:作らない|不要)/, 'no daemon or scheduler'],
    [/Claude Code[^\n]*公式情報のみ・実セッション未検証/, 'Claude Code stays unverified'],
  ]) assert.match(guide, pattern, why);
  assert.doesNotMatch(hosts, /他セッションの操作や新たな実装担当の起動は代替手段にしない/, 'old absolute sentence must be reconciled');
});
