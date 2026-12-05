import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { requireSymlinks } from './helpers.mjs';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const names = ['sdd-tdd', 'existing-code-requirements', 'technical-writing'];
const hosts = ['.github', '.claude'];

test('symlink capability gating reports only expected fixture limitations (synthetic errors)', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-symlink-probe-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  let code = 'EPERM';
  const mocked = t.mock.method(fs, 'symlinkSync', () => { throw Object.assign(new Error('fixture error'), { code }); });
  syncBuiltinESMExports();
  t.after(() => {
    mocked.mock.restore();
    syncBuiltinESMExports();
  });
  const skipped = [];
  const context = { skip: (reason) => skipped.push(reason) };
  assert.equal(requireSymlinks(context, temp, ['dir']), false);
  assert.match(skipped[0], /dir.*EPERM.*not executed/);
  assert.deepEqual(readdirSync(temp), [], 'probe leaves no fixtures behind');
  code = 'EIO';
  assert.throws(() => requireSymlinks(context, temp, ['file']), { code: 'EIO' });
  assert.equal(skipped.length, 1, 'unexpected errors must not become skips');
  assert.deepEqual(readdirSync(temp), []);
});

function snapshot(directory, times = false) {
  const result = {};
  function walk(dir, prefix = '') {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const key = prefix ? `${prefix}/${name}` : name;
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) result[key] = { link: readlinkSync(path) };
      else if (stat.isDirectory()) walk(path, key);
      else result[key] = {
        hash: createHash('sha256').update(readFileSync(path)).digest('hex'),
        ...(times ? { mtime: stat.mtimeMs, inode: stat.ino } : {}),
      };
    }
  }
  walk(directory);
  return result;
}

function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'musubix7-npm init-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const source = join(temp, 'distribution');
  const target = join(temp, 'caller');
  mkdirSync(source);
  mkdirSync(target);
  for (const path of ['bin', 'package.json', '.github/skills']) {
    cpSync(join(root, path), join(source, path), { recursive: true });
  }
  const run = (...args) => spawnSync(process.execPath, [join(source, 'bin/musubix.mjs'), ...args], {
    cwd: target, encoding: 'utf8',
  });
  return { temp, source, target, run };
}

// SDD-TEST: TEST-NPM-CWD
test('npm init uses caller cwd, installs all Skills/hosts and repeat is a write-free no-op', (t) => {
  const { source, target, run } = fixture(t);
  for (const [path, content] of [
    ['README.md', 'user documentation'], ['.sdd/specs/user.md', 'user spec'],
    ['.github/skills/other/SKILL.md', 'another Skill'], ['src/app.mjs', 'user code'],
    ['LICENSE', 'user project license'],
  ]) {
    mkdirSync(dirname(join(target, path)), { recursive: true });
    writeFileSync(join(target, path), content);
  }
  const protectedFiles = snapshot(target, true);
  const sourceBefore = snapshot(source, true);
  const first = run('init');
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const { version } = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
  for (const name of names) {
    const baseline = name === 'sdd-tdd' ? 'skill-install.json' : `skill-install-${name}.json`;
    assert.equal(JSON.parse(readFileSync(join(target, '.sdd', baseline), 'utf8')).identity, `musubix8@${version}`);
    for (const host of hosts) {
      const destination = join(target, host, 'skills', name);
      assert.ok(existsSync(join(destination, 'SKILL.md')), `${host}/${name} must be installed`);
      assert.ok(existsSync(join(destination, 'LICENSE')), `${host}/${name} must retain its license`);
      assert.equal(lstatSync(join(destination, 'LICENSE')).isFile(), true, 'standalone notice, not a source link');
      assert.deepEqual(readFileSync(join(destination, 'LICENSE')), readFileSync(join(root, 'LICENSE')));
      assert.deepEqual(snapshot(destination), snapshot(join(source, '.github/skills', name)));
      if (name === 'sdd-tdd') {
        assert.deepEqual(readFileSync(join(destination, 'scripts/ears.mjs')), readFileSync(join(root, '.github/skills/sdd-tdd/scripts/ears.mjs')));
      }
    }
  }
  for (const [path, entry] of Object.entries(protectedFiles)) {
    assert.deepEqual(snapshot(target, true)[path], entry, `preserve ${path}`);
  }
  assert.equal(existsSync(join(target, '.git')), false);
  const beforeRepeat = snapshot(target, true);
  const second = run('init');
  assert.equal(second.status, 0, second.stderr || second.stdout);
  assert.equal(JSON.parse(second.stdout).changed, false);
  assert.deepEqual(snapshot(target, true), beforeRepeat, 'no metadata or content rewrites');
  assert.deepEqual(snapshot(source, true), sourceBefore, 'never write distribution source');
});

// SDD-TEST: TEST-TW-INSTALL
test('new writing Skill unknown baseline and edits prevent writes to every other target', async (t) => {
  for (const baseline of ['unknown', 'edited']) {
    await t.test(baseline, (t) => {
      const { source, target, run } = fixture(t);
      const destination = join(target, '.claude/skills/technical-writing');
      if (baseline === 'unknown') {
        cpSync(join(source, '.github/skills/existing-code-requirements'), destination, { recursive: true });
      } else {
        assert.equal(run('init').status, 0);
        assert.ok(existsSync(join(destination, 'SKILL.md')), 'writing Skill must be installed before editing');
        writeFileSync(join(destination, 'SKILL.md'), 'user writing instructions');
      }
      writeFileSync(join(source, '.github/skills/sdd-tdd/SKILL.md'), 'changed upstream');
      const before = snapshot(target, true);
      const result = run('init');
      assert.notEqual(result.status, 0, 'writing Skill conflict must reject the entire batch');
      assert.match(result.stdout + result.stderr, /unknown baseline|protected/);
      assert.deepEqual(snapshot(target, true), before);
    });
  }
});

// SDD-TEST: TEST-NPM-ARGS
test('npm init rejects unknown commands/options without side effects', (t) => {
  const { target, run } = fixture(t);
  for (const args of [[], ['publish'], ['init', '--force'], ['init', '../elsewhere']]) {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /usage: musubix8 init/);
    assert.deepEqual(readdirSync(target), []);
  }
});

// SDD-TEST: TEST-NPM-PROTECT
test('npm init preflights unknown ECR baseline before writing the first Skill', (t) => {
  const { source, target, run } = fixture(t);
  const existing = join(target, '.claude/skills/existing-code-requirements');
  cpSync(join(source, '.github/skills/existing-code-requirements'), existing, { recursive: true });
  const before = snapshot(target, true);
  const result = run('init');
  assert.notEqual(result.status, 0, 'identical unknown baseline must not be silently adopted');
  assert.match(result.stdout + result.stderr, /unknown baseline/);
  assert.deepEqual(snapshot(target, true), before, 'all-target preflight must precede writes');
});

// SDD-TEST: TEST-NPM-BASELINE
test('npm init protects edits, extra/missing files and mode changes before updating other targets', async (t) => {
  for (const mutation of ['edit', 'extra', 'missing', 'mode', 'license-edit', 'license-missing']) {
    await t.test(mutation, (t) => {
      const { source, target, run } = fixture(t);
      const first = run('init');
      assert.equal(first.status, 0, first.stdout + first.stderr);
      const file = join(target, '.claude/skills/existing-code-requirements/SKILL.md');
      assert.ok(existsSync(file), 'ECR must be installed before baseline protection');
      const license = join(dirname(file), 'LICENSE');
      if (mutation.startsWith('license-')) assert.ok(existsSync(license), 'ECR license must be installed');
      if (mutation === 'edit') writeFileSync(file, 'user edit');
      if (mutation === 'extra') writeFileSync(join(dirname(file), 'extra.md'), 'user extra');
      if (mutation === 'missing') rmSync(file);
      if (mutation === 'license-edit') writeFileSync(license, 'local notice edit');
      if (mutation === 'license-missing') rmSync(license);
      if (mutation === 'mode') {
        const metadata = join(target, '.sdd/skill-install-existing-code-requirements.json');
        const value = JSON.parse(readFileSync(metadata, 'utf8'));
        value.mode = 'link';
        writeFileSync(metadata, JSON.stringify(value));
      }
      writeFileSync(join(source, '.github/skills/sdd-tdd/SKILL.md'), 'new upstream version');
      const before = snapshot(target, true);
      const sourceBefore = snapshot(source, true);
      const result = run('init');
      assert.notEqual(result.status, 0);
      assert.match(result.stdout + result.stderr, /protected|baseline|mode/);
      assert.deepEqual(snapshot(target, true), before, 'later conflict must prevent earlier update');
      assert.deepEqual(snapshot(source, true), sourceBefore);
    });
  }
});

// SDD-TEST: TEST-NPM-LINKS
test('npm init refuses external/broken links and links aliasing package source without writes', async (t) => {
  for (const boundary of ['external', 'broken', 'source-alias', 'metadata']) {
    await t.test(boundary, (t) => {
      const { temp, source, target, run } = fixture(t);
      if (!requireSymlinks(t, temp, [boundary === 'metadata' ? 'file' : 'dir'])) return;
      const outside = join(temp, 'outside');
      mkdirSync(outside);
      if (boundary === 'external' || boundary === 'broken') {
        symlinkSync(boundary === 'external' ? outside : join(temp, 'missing'), join(target, '.claude'), 'dir');
      } else if (boundary === 'metadata') {
        mkdirSync(join(target, '.sdd'));
        symlinkSync(join(outside, 'missing'), join(target, '.sdd/skill-install-existing-code-requirements.json'), 'file');
      } else {
        const localSource = join(target, 'node_modules/musubix8');
        cpSync(source, localSource, { recursive: true });
        mkdirSync(join(target, '.claude/skills'), { recursive: true });
        symlinkSync(join(localSource, '.github/skills/existing-code-requirements'),
          join(target, '.claude/skills/existing-code-requirements'), 'dir');
      }
      const before = snapshot(target, true);
      const sourceBefore = snapshot(source, true);
      const result = run('init');
      assert.notEqual(result.status, 0);
      assert.deepEqual(snapshot(target, true), before);
      assert.deepEqual(snapshot(source, true), sourceBefore);
      assert.deepEqual(readdirSync(outside), []);
      assert.equal(statSync(source).isDirectory(), true);
    });
  }
});
