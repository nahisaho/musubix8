import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkPackage, verifyArchiveEntries } from '../scripts/check-package.mjs';
import { npmSync } from './helpers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const workflowPath = join(root, '.github/workflows/npm-release-check.yml');

function sourceScript(workflow) {
  workflow = workflow.replace(/\r\n/g, '\n');
  const checkout = workflow.match(/- uses: actions\/checkout@[^\n]+\n([\s\S]*?)(?=      - )/);
  assert.ok(checkout, 'source checkout block is required');
  assert.match(checkout[1], /ref: \$\{\{ inputs\.commit \}\}/);
  assert.match(checkout[1], /fetch-depth: 0/);
  assert.match(workflow, /WORKFLOW_COMMIT: \$\{\{ github\.sha \}\}/);
  const script = workflow.match(/- name: Confirm source commit\n        run: \|\n([\s\S]*?)(?=      - )/);
  assert.ok(script, 'source verification shell block is required');
  return script[1].split('\n').map((line) => line.replace(/^          /, '')).join('\n');
}

test('workflow source extraction accepts LF/CRLF and rejects missing verification blocks', () => {
  const workflow = readFileSync(workflowPath, 'utf8');
  const expected = sourceScript(workflow.replace(/\r?\n/g, '\n'));
  assert.ok(expected.trim().length > 0);
  for (const ending of ['\n', '\r\n']) {
    const input = workflow.replace(/\r?\n/g, ending);
    assert.equal(sourceScript(input), expected);
    assert.throws(() => sourceScript(input.replace('Confirm source commit', 'Missing step')), /shell block/);
    assert.throws(() => sourceScript(input.replaceAll('inputs.commit', 'inputs.other')), /ref:/);
  }
});

test('release workflow verifies the archive without npm publishing or credentials', () => {
  const workflow = readFileSync(workflowPath, 'utf8');
  assert.match(workflow, /npm pack --ignore-scripts/);
  assert.match(workflow, /node scripts\/check-package\.mjs/);
  assert.doesNotMatch(workflow, /\bnpm\s+publish\b|NODE_AUTH_TOKEN|NPM_TOKEN/);
});

// SDD-TEST: TEST-WIN-LISTING
test('archive listing accepts LF/CRLF without trimming filenames or hiding invalid entries', () => {
  const expected = ['LICENSE', 'README.md'];
  for (const ending of ['\n', '\r\n']) {
    verifyArchiveEntries(expected.map((file) => `package/${file}`).join(ending) + ending, expected);
  }
  for (const ending of ['\n', '\r\n']) {
    const valid = expected.map((file) => `package/${file}`).join(ending) + ending;
    verifyArchiveEntries(valid, expected);
    for (const invalid of [
      valid + ending, valid + `package/extra${ending}`, valid.replace(`package/README.md${ending}`, ''),
      valid.replace('README.md', 'README.md '), valid.replace('README.md', 'README.md\rX'),
      valid.replace('README.md', ' LICENSE'), valid + `package/LICENSE${ending}`,
    ]) assert.throws(() => verifyArchiveEntries(invalid, expected), /allowlist/);
  }
});

test('npm launch errors are reported explicitly instead of a null exit status', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-npm-launch-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  assert.throws(() => npmSync(['--version'], { cwd: join(temp, 'missing') }), { code: 'ENOENT' });
});

// SDD-TEST: TEST-PUB-SOURCE
test('workflow checks out the approved source and rejects mismatched or unrelated commits', () => {
  const workflow = readFileSync(workflowPath, 'utf8');
  const script = sourceScript(workflow);
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-source-'));
  try {
    const git = (...args) => {
      const p = spawnSync('git', args, { cwd: temp, encoding: 'utf8',
        env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
          GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' } });
      if (p.error) throw p.error;
      assert.equal(p.status, 0, p.stderr);
      return p.stdout.trim();
    };
    git('init', '--quiet');
    git('commit', '--quiet', '--allow-empty', '-m', 'source');
    const source = git('rev-parse', 'HEAD');
    git('commit', '--quiet', '--allow-empty', '-m', 'workflow definition');
    const definition = git('rev-parse', 'HEAD');
    git('checkout', '--quiet', '--detach', source);
    const check = (commit, workflowCommit) => {
      const p = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', script], {
        cwd: temp, encoding: 'utf8',
        env: { ...process.env, EXPECTED_COMMIT: commit, WORKFLOW_COMMIT: workflowCommit },
      });
      if (p.error) throw p.error;
      return p;
    };
    assert.equal(check(source, definition).status, 0, 'older approved source must be accepted');
    assert.notEqual(check(definition, definition).status, 0, 'HEAD mismatch must fail');
    assert.notEqual(check('main', definition).status, 0, 'non-SHA input must fail');
    git('checkout', '--quiet', '--orphan', 'unrelated');
    git('commit', '--quiet', '--allow-empty', '-m', 'unrelated source');
    const unrelated = git('rev-parse', 'HEAD');
    assert.notEqual(check(unrelated, definition).status, 0, 'unrelated source must fail');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

// SDD-TEST: TEST-PUB-ARCHIVE
test('publish guard accepts exactly the verified tarball and rejects version, content, extra and missing files', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-publish-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const source = join(temp, 'source');
  const packed = join(temp, 'packed');
  const extracted = join(temp, 'extracted');
  for (const dir of [source, packed, extracted]) mkdirSync(dir);
  mkdirSync(join(source, 'docs'));
  const guide = 'docs/application-development-guide-ja.md';
  for (const path of ['package.json', 'README.md', 'README-ja.md', 'LICENSE', 'bin', '.github/skills', guide]) {
    cpSync(join(root, path), join(source, path), { recursive: true });
  }
  const command = (name, args, cwd = source) => {
    const options = { cwd, encoding: 'utf8', env: { ...process.env,
      npm_config_offline: 'true', npm_config_cache: join(temp, 'cache'),
      npm_config_userconfig: join(temp, 'unused-user.npmrc'),
      npm_config_globalconfig: join(temp, 'unused-global.npmrc') } };
    const p = name === 'npm' ? npmSync(args, options) : spawnSync(name, args, options);
    if (p.error) throw p.error;
    assert.equal(p.status, 0, p.stderr);
    return p.stdout;
  };
  const metadata = command('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', packed]);
  const manifest = join(packed, 'pack.json');
  writeFileSync(manifest, metadata);
  const [pack] = JSON.parse(metadata);
  const archive = join(packed, pack.filename);
  const original = readFileSync(archive);
  assert.equal(checkPackage(source, manifest, pack.version), archive);
  const packedFiles = new Set(pack.files.map((entry) => resolve(source, entry.path)));
  for (const file of ['README.md', 'README-ja.md', guide]) {
    assert.ok(packedFiles.has(resolve(source, file)), `${file} must ship with the package`);
    const text = readFileSync(join(source, file), 'utf8');
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (!/^(?:https?:|#)/.test(match[1])) {
        const path = resolve(source, dirname(file), match[1].split('#')[0]);
        assert.ok(packedFiles.has(path), `${file} links outside package: ${match[1]}`);
      }
    }
  }
  assert.throws(() => checkPackage(source, manifest, 'not-this-version'), /version/);
  assert.deepEqual(readFileSync(archive), original, 'guard must not rewrite the tarball');
  command('tar', ['-xzf', archive, '-C', extracted]);
  const paths = pack.files.map((entry) => `package/${entry.path}`);
  const license = join(extracted, 'package/LICENSE');
  const originalLicense = readFileSync(license);
  mkdirSync(join(extracted, 'package/.sdd'));
  writeFileSync(join(extracted, 'package/.sdd/not-for-distribution'), 'unwanted audit data');
  for (const change of ['content', 'extra', 'missing', 'missing-translation']) {
    await t.test(change, () => {
      writeFileSync(license, change === 'content' ? 'modified license' : originalLicense);
      const entries = change === 'extra' ? [...paths, 'package/.sdd/not-for-distribution'] :
        change === 'missing' ? paths.filter((p) => p !== 'package/.github/skills/sdd-tdd/LICENSE') :
          change === 'missing-translation' ? paths.filter((p) => p !== 'package/README-ja.md') : paths;
      command('tar', ['-czf', archive, '-C', extracted, ...entries]);
      assert.throws(() => checkPackage(source, manifest, pack.version), /content|files|allowlist|license/);
    });
  }
});
