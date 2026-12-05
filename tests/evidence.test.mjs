import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { snapshot } from '../.github/skills/sdd-tdd/scripts/evidence.mjs';
import { bindContract, checkContract } from '../.github/skills/sdd-tdd/scripts/contract.mjs';
import { checkTdd } from '../.github/skills/sdd-tdd/scripts/tdd.mjs';
import { selectContext } from '../.github/skills/sdd-tdd/scripts/context.mjs';

const script = fileURLToPath(new URL('../.github/skills/sdd-tdd/scripts/evidence.mjs', import.meta.url));
const run = (root, ...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });

// SDD-TEST: TEST-HARD-CONTEXT-CLI
test('REQ-HARD-06: CLI stdout itself respects exact UTF8 byte boundary without JSON overhead', (t) => {
  const { root } = fixture(t);
  writeFileSync(join(root, 'spec.md'), '日本語');
  const index = { nodes: [{ id: 'one', reqs: ['REQ-X'], features: [], files: [],
    paths: ['spec.md'], deps: [] }] };
  writeFileSync(join(root, 'context.json'), JSON.stringify(index));
  const expected = '## spec.md\n日本語\n';
  const bytes = Buffer.byteLength(expected);
  const contextScript = fileURLToPath(new URL('../.github/skills/sdd-tdd/scripts/context.mjs', import.meta.url));
  const invoke = (limit) => spawnSync(process.execPath, [contextScript, 'context.json', 'req:REQ-X', String(limit)],
    { cwd: root, encoding: 'utf8' });
  const exact = invoke(bytes);
  assert.equal(exact.status, 0, exact.stderr);
  assert.equal(Buffer.byteLength(exact.stdout), bytes);
  assert.equal(exact.stdout, expected);
  const overflow = invoke(bytes - 1);
  assert.equal(overflow.status, 1);
  assert.equal(overflow.stdout, '');
  assert.match(overflow.stderr, /overflow/);
});

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'musubix7-current-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries({
    'spec.md': 'REQ-INIT-009', 'src.mjs': 'implementation', 'test.mjs': 'test',
    'config.json': '{}', 'lock.json': '{}', 'unrelated.md': 'notes',
  })) writeFileSync(join(root, path), content);
  const dir = join(root, '.sdd', 'verification', 'feature');
  mkdirSync(join(dir, 'current'), { recursive: true });
  mkdirSync(join(dir, 'history'));
  const manifest = join(dir, 'manifest.json');
  const check = { id: 'test', command: 'node --test test.mjs',
    inputs: ['spec.md', 'src.mjs', 'test.mjs', 'config.json', 'lock.json'] };
  const pass = { id: check.id, command: check.command, status: 'pass', executed: true,
    exitCode: 0, skipped: 0, inputs: snapshot(root, check.inputs) };
  const saveManifest = (checks = [check]) => writeFileSync(manifest, JSON.stringify({ checks }));
  const current = join(dir, 'current', 'test.json');
  saveManifest();
  writeFileSync(current, JSON.stringify(pass));
  return { root, dir, manifest, check, pass, current, saveManifest };
}

// SDD-TEST: TEST-HARD-CONTEXT
test('REQ-HARD-06: explicit closure and exact UTF8 byte budget reject unknown/ambiguous/cycle/missing', (t) => {
  const { root } = fixture(t);
  writeFileSync(join(root, 'spec.md'), '日本語\n');
  const index = { nodes: [
    { id: 'feature', reqs: ['REQ-X'], features: ['shopping'], files: ['src.mjs'],
      paths: ['spec.md'], deps: ['test'] },
    { id: 'test', reqs: [], features: [], files: ['test.mjs'], paths: ['test.mjs'], deps: [] },
    { id: 'unrelated', reqs: [], features: [], files: [], paths: ['does-not-exist'], deps: ['unknown'] },
  ] };
  const result = selectContext(root, index, 'req:REQ-X', 1000);
  assert.equal(result.ok, true);
  assert.match(result.context, /日本語/);
  assert.deepEqual(result.paths, ['test.mjs', 'spec.md']);
  const bytes = Buffer.byteLength(result.context, 'utf8');
  assert.equal(result.bytes, bytes);
  assert.equal(selectContext(root, index, 'file:src.mjs', bytes).ok, true);
  const overflow = selectContext(root, index, 'feature:shopping', bytes - 1);
  assert.equal(overflow.ok, false);
  assert.equal(overflow.complete, false);
  assert.equal(Object.hasOwn(overflow, 'context'), false);
  for (const selector of ['unknown', 'req:MISSING', 'file:missing', 'feature:unknown']) {
    assert.equal(selectContext(root, index, selector, 1000).ok, false);
  }
  for (const mutate of [
    (i) => { i.nodes[1].reqs = ['REQ-X']; },
    (i) => { i.nodes[1].deps = ['feature']; },
    (i) => { i.nodes[1].deps = ['missing']; },
    (i) => { i.nodes[1].paths = ['missing']; },
    (i) => { i.nodes[1].id = 'feature'; },
  ]) {
    const invalid = structuredClone(index);
    mutate(invalid);
    assert.equal(selectContext(root, invalid, 'req:REQ-X', 1000).ok, false);
  }
  for (const budget of [0, -1, 1.5, '1000']) {
    assert.equal(selectContext(root, index, 'req:REQ-X', budget).ok, false);
  }
});

// SDD-TEST: TEST-HARD-TDD
test('REQ-HARD-03: recorded assertion Red/Green and refactor baseline reject inconsistent events', (t) => {
  const { root } = fixture(t);
  const event = {
    test: 'TEST-X', command: 'node --test test.mjs', testInputs: snapshot(root, ['test.mjs']),
    executed: true, status: 'pass', exitCode: 0, skipped: 0,
    assertionFailures: 0, otherFailures: 0, start: 10, end: 20,
  };
  const record = {
    kind: 'feature', inputs: ['src.mjs', 'test.mjs'],
    events: [
      { ...event, phase: 'red', status: 'fail', exitCode: 1, assertionFailures: 1 },
      { ...event, phase: 'green', start: 21, end: 30 },
    ],
  };
  const check = (r) => { r.binding = bindContract(root, r); return checkTdd(root, r); };
  assert.equal(check(record).ok, true);
  for (const mutate of [
    (r) => { r.events.reverse(); },
    (r) => { r.events[0].otherFailures = 1; },
    (r) => { r.events[0].assertionFailures = 0; },
    (r) => { r.events[0].exitCode = 0; },
    (r) => { r.events[0].skipped = 1; },
    (r) => { r.events[1].command = 'other'; },
    (r) => { r.events[1].test = 'TEST-OTHER'; },
    (r) => { r.events[1].start = 19; },
    (r) => { r.events[1].testInputs = {}; },
    (r) => { r.events[1].assertionFailures = 1; },
    (r) => { r.events[1].executed = false; },
  ]) {
    const invalid = structuredClone(record);
    mutate(invalid);
    assert.equal(check(invalid).ok, false);
  }
  const refactor = { ...record, kind: 'refactor', events: [
    { ...event, phase: 'baseline' }, { ...event, phase: 'green', start: 21, end: 30 },
  ] };
  assert.equal(check(refactor).ok, true);
  writeFileSync(join(root, 'test.mjs'), 'changed test');
  assert.equal(check(refactor).ok, false, 'even rebound record must match recorded test content');
});

test('REQ-INIT-008: manifest と check別 current の成功を受理する', (t) => {
  const { root, manifest } = fixture(t);
  const result = run(root, 'check', manifest);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.equal(result.stdout.trim(), 'PASS');
});

test('REQ-INIT-009: missing/corrupt/interrupted/failed/未完了/skip を拒否する', (t) => {
  const { root, dir, manifest, pass, current } = fixture(t);
  for (const change of [
    { status: 'fail', exitCode: 1 }, { status: 'incomplete', executed: false },
    { status: 'skipped', skipped: 1 }, { skipped: 1 }, { executed: false },
    { exitCode: null }, { inputs: {} }, { command: 'other' }, { id: 'other' },
  ]) {
    writeFileSync(current, JSON.stringify({ ...pass, ...change }));
    assert.equal(run(root, 'check', manifest).status, 1, JSON.stringify(change));
  }
  writeFileSync(current, '{"id":');
  assert.equal(run(root, 'check', manifest).status, 1);
  rmSync(current);
  assert.equal(run(root, 'check', manifest).status, 1);
  writeFileSync(current, JSON.stringify(pass));
  const pending = join(dir, 'current', 'test.pending');
  writeFileSync(pending, '');
  assert.match(run(root, 'check', manifest).stdout, /interrupted/);
});

// SDD-TEST: TEST-BDD-PENDING
// BDD-TEST: SCN-BDD-007 TEST-BDD-PENDING
test('REQ-BDD-005: documented pre-execution result remains unverified, not stale', (t) => {
  const { root, manifest, check, pass, current } = fixture(t);
  const scenarios = [{ id: 'SCN-BDD-007', checks: [check.id] }];
  writeFileSync(manifest, JSON.stringify({ checks: [check], scenarios }));
  const incoming = join(root, 'pending.json');
  writeFileSync(incoming, JSON.stringify({ id: check.id, status: 'incomplete', executed: false }));
  assert.equal(run(root, 'record', manifest, check.id, incoming).status, 0);
  const pending = run(root, 'check', manifest, '--json');
  assert.equal(pending.status, 1);
  assert.equal(JSON.parse(pending.stdout).scenarios[0].status, 'unverified');

  writeFileSync(current, JSON.stringify({ ...pass, command: 'changed command' }));
  const stale = run(root, 'check', manifest, '--json');
  assert.equal(stale.status, 1);
  assert.equal(JSON.parse(stale.stdout).scenarios[0].status, 'stale');

  writeFileSync(current, JSON.stringify({
    ...pass, status: 'incomplete', executed: true, scenarios: ['SCN-BDD-007'],
  }));
  const incomplete = run(root, 'check', manifest, '--json');
  assert.equal(incomplete.status, 1);
  assert.equal(JSON.parse(incomplete.stdout).scenarios[0].status, 'unverified');
});

// SDD-TEST: TEST-HARD-BDD-EVIDENCE
// BDD-TEST: SCN-BDD-006 TEST-HARD-BDD-EVIDENCE
test('REQ-BDD-005: scenario evidence distinguishes pass, unverified, fail, and stale', (t) => {
  const { root, manifest, check, pass, dir } = fixture(t);
  const scenarioCheck = { id: 'scenario', command: 'node --test scenario.test.mjs', inputs: ['unrelated.md'] };
  const scenarioPass = {
    ...pass, id: scenarioCheck.id, command: scenarioCheck.command,
    inputs: snapshot(root, scenarioCheck.inputs), scenarios: ['SCN-BDD-EVIDENCE-02'],
  };
  writeFileSync(join(dir, 'current', 'test.json'), JSON.stringify({ ...pass, scenarios: ['SCN-BDD-006'] }));
  writeFileSync(join(dir, 'current', 'scenario.json'), JSON.stringify(scenarioPass));
  const scenarios = [
    { id: 'SCN-BDD-006', checks: [check.id] },
    { id: 'SCN-BDD-EVIDENCE-02', checks: [scenarioCheck.id] },
  ];
  writeFileSync(manifest, JSON.stringify({ checks: [check, scenarioCheck], scenarios }));
  const inspect = () => JSON.parse(run(root, 'check', manifest, '--json').stdout);

  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'pass']);
  assert.match(run(root, 'check', manifest).stdout, /SCN-BDD-006: PASS/);
  rmSync(join(dir, 'current', 'scenario.json'));
  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'unverified']);

  writeFileSync(join(dir, 'current', 'scenario.json'), JSON.stringify({
    ...scenarioPass, status: 'fail', exitCode: 1,
  }));
  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'fail']);
  writeFileSync(join(root, 'unrelated.md'), 'changed failing-check input');
  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'stale']);

  writeFileSync(join(dir, 'current', 'scenario.json'), JSON.stringify(scenarioPass));
  writeFileSync(join(root, 'unrelated.md'), 'changed scenario evidence input');
  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'stale']);
  assert.equal(inspect().ok, false);

  writeFileSync(join(root, 'unrelated.md'), 'notes');
  writeFileSync(manifest, JSON.stringify({
    checks: [check, { ...scenarioCheck, command: 'node --test changed.mjs' }], scenarios,
  }));
  assert.deepEqual(inspect().scenarios.map(({ status }) => status), ['pass', 'stale']);

  writeFileSync(manifest, JSON.stringify({
    checks: [check], scenarios: [{ id: 'SCN-BDD-EVIDENCE-03', checks: ['unknown'] }],
  }));
  assert.equal(inspect().ok, false, 'unknown check references are rejected');
});

// SDD-TEST: TEST-BDD-EVIDENCE-SCOPE
// BDD-TEST: SCN-BDD-008 TEST-BDD-EVIDENCE-SCOPE
test('REQ-BDD-006: changing scenario scope cannot reuse a passing check', (t) => {
  const { root, manifest, check, pass, current, dir } = fixture(t);
  const other = { ...check, id: 'other' };
  const checks = [check, other];
  const a = 'SCN-BDD-008';
  const b = 'SCN-OTHER';
  const save = (aChecks) => writeFileSync(manifest, JSON.stringify({
    checks, scenarios: [{ id: a, checks: aChecks }, { id: b, checks: [other.id] }],
  }));
  const inspect = (exit) => {
    const result = run(root, 'check', manifest, '--json');
    assert.equal(result.status, exit, result.stdout + result.stderr);
    return JSON.parse(result.stdout).scenarios.map(({ status }) => status);
  };
  const otherCurrent = join(dir, 'current', 'other.json');
  const otherPass = { ...pass, id: other.id };
  writeFileSync(current, JSON.stringify({ ...pass, scenarios: [a] }));
  writeFileSync(otherCurrent, JSON.stringify({ ...otherPass, scenarios: [b] }));
  save([check.id]);
  assert.deepEqual(inspect(0), ['pass', 'pass']);

  writeFileSync(current, JSON.stringify(pass));
  assert.deepEqual(inspect(1), ['stale', 'pass'], 'legacy result lacks a binding');
  writeFileSync(current, JSON.stringify({ ...pass, scenarios: [a] }));
  save([other.id]);
  assert.deepEqual(inspect(1), ['stale', 'stale']);
  writeFileSync(otherCurrent, JSON.stringify({ ...otherPass, scenarios: [a, a] }));
  assert.deepEqual(inspect(1), ['stale', 'stale'], 'duplicate bindings cannot replace other IDs');
  writeFileSync(otherCurrent, JSON.stringify({ ...otherPass, scenarios: [b, a] }));
  assert.deepEqual(inspect(1), ['pass', 'pass'], 'old check has not lost its binding yet');
  writeFileSync(current, JSON.stringify(pass));
  assert.deepEqual(inspect(0), ['pass', 'pass']);
});

// SDD-TEST: TEST-BDD-NAMED-NODE
// BDD-TEST: SCN-BDD-009 TEST-BDD-NAMED-NODE
test('REQ-BDD-007: required names must be real passing cases in a complete native run', (t) => {
  const { root, manifest, check, pass, current } = fixture(t);
  const reporter = fileURLToPath(new URL('../.github/skills/sdd-tdd/scripts/node-test-report.mjs', import.meta.url));
  writeFileSync(join(root, 'test.mjs'), `import { suite, test } from 'node:test';
test('required first', () => {});
test('required second', () => {});
test('skippable', { skip: true }, () => {});
test('unfinished', { todo: true }, () => {});
test('duplicate', () => {});
test('duplicate', () => {});
suite('not a test', () => test('child', () => {}));
`);
  const output = 'report.json';
  const scenario = 'SCN-BDD-009';
  const save = (command, nodeTests, nodeReport) => {
    writeFileSync(manifest, JSON.stringify({
      checks: [{ ...check, command, nodeTests }], scenarios: [{ id: scenario, checks: [check.id] }],
    }));
    writeFileSync(current, JSON.stringify({
      ...pass, command, scenarios: [scenario], inputs: snapshot(root, check.inputs), nodeReport,
    }));
  };
  const inspect = (exit) => {
    const result = run(root, 'check', manifest, '--json');
    assert.equal(result.status, exit, result.stdout + result.stderr);
    return JSON.parse(result.stdout);
  };
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const execute = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', env });
  const empty = ['--test', '--test-name-pattern=^missing$', 'test.mjs'];
  const native = execute(empty);
  assert.equal(native.status, 0, native.stdout + native.stderr);
  save(`node ${empty.join(' ')}`, ['required first']);
  assert.match(inspect(1).issues[0], /missing or invalid Node test report/);

  writeFileSync(join(root, 'empty.test.mjs'), '');
  const observe = (pattern, names, ...extraFiles) => {
    const args = ['--test', `--test-reporter=${reporter}`, `--test-name-pattern=${pattern}`, 'test.mjs', ...extraFiles];
    const result = execute(args);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(result.stdout, result.stderr);
    writeFileSync(join(root, output), result.stdout);
    save(`node ${args.map((arg) => JSON.stringify(arg)).join(' ')}`, names, {
      path: output, sha256: snapshot(root, [output])[output],
    });
  };
  observe('^required', ['required first', 'required second'], 'empty.test.mjs');
  assert.equal(inspect(0).scenarios[0].status, 'pass');
  writeFileSync(join(root, output), '{}');
  assert.match(inspect(1).issues[0], /changed Node test report/);

  for (const [pattern, names, issue] of [
    ['^missing$', ['required first'], /did not pass exactly once/],
    ['^missing$', ['test.mjs'], /did not pass exactly once/],
    ['^required first$', ['required first', 'required second'], /did not pass exactly once/],
    ['^duplicate$', ['duplicate'], /did not pass exactly once/],
    ['^skippable$', ['skippable'], /unsuccessful or incomplete Node test report/],
    ['^unfinished$', ['unfinished'], /unsuccessful or incomplete Node test report/],
    ['not a test', ['not a test'], /did not pass exactly once/],
  ]) {
    observe(pattern, names);
    const result = inspect(1);
    assert.equal(result.scenarios[0].status, 'unverified');
    assert.match(result.issues[0], issue);
  }
});

test('REQ-INIT-005/009: 無関係変更は再利用、関連入力・command・共通config・lockはstale', (t) => {
  const { root, manifest, check, saveManifest } = fixture(t);
  writeFileSync(join(root, 'unrelated.md'), 'new notes');
  assert.equal(run(root, 'check', manifest).status, 0);
  for (const path of check.inputs) {
    const old = readFileSync(join(root, path));
    writeFileSync(join(root, path), 'changed');
    assert.match(run(root, 'check', manifest).stdout, /stale/, path);
    writeFileSync(join(root, path), old);
  }
  saveManifest([{ ...check, command: 'other command' }]);
  assert.equal(run(root, 'check', manifest).status, 1);
});

test('REQ-INIT-008/010: 通常gateはhistoryを読まず、古い成功でcurrentを復活させない', (t) => {
  const { root, dir, manifest, check, pass, current, saveManifest } = fixture(t);
  const before = JSON.parse(run(root, 'check', manifest, '--json').stdout);
  writeFileSync(join(dir, 'history', 'old-success.json'), JSON.stringify(pass));
  writeFileSync(join(dir, 'history', 'broken.json'), '{');
  const after = JSON.parse(run(root, 'check', manifest, '--json').stdout);
  assert.equal(after.ok, true);
  assert.deepEqual(after.io, before.io);
  assert.equal(after.io.files, 7);
  writeFileSync(current, JSON.stringify({ ...pass, status: 'fail', exitCode: 1 }));
  const other = { id: 'lint', command: 'lint', inputs: ['config.json'] };
  saveManifest([check, other]);
  writeFileSync(join(dir, 'current', 'lint.json'), JSON.stringify({
    ...pass, id: other.id, command: other.command, inputs: snapshot(root, other.inputs),
  }));
  assert.equal(run(root, 'check', manifest).status, 1);
  rmSync(current);
  assert.equal(run(root, 'check', manifest).status, 1);
  saveManifest();
  writeFileSync(current, JSON.stringify(pass));
  rmSync(join(dir, 'history'), { recursive: true });
  writeFileSync(join(dir, 'history'), 'not even a directory');
  assert.equal(run(root, 'check', manifest).status, 0);
});

test('REQ-INIT-010: recordは監査を保存し、未完了と最新失敗を直接反映する', (t) => {
  const { root, dir, manifest, pass } = fixture(t);
  const incoming = join(root, 'incoming.json');
  const record = (value) => {
    writeFileSync(incoming, JSON.stringify(value));
    const result = run(root, 'record', manifest, 'test', incoming);
    assert.equal(result.status, 0, result.stderr);
  };
  record({ ...pass, status: 'incomplete', executed: false });
  assert.equal(run(root, 'check', manifest).status, 1);
  record({ ...pass, status: 'fail', exitCode: 1 });
  assert.equal(run(root, 'check', manifest).status, 1);
  record(pass);
  assert.equal(run(root, 'check', manifest).status, 0);
  const history = readdirSync(join(dir, 'history')).map((name) =>
    JSON.parse(readFileSync(join(dir, 'history', name))));
  assert.deepEqual(history.map((r) => r.status).sort(),
    ['fail', 'fail', 'incomplete', 'incomplete', 'pass', 'pass']);
  const pending = join(dir, 'current', 'test.pending');
  writeFileSync(pending, '');
  assert.equal(run(root, 'record', manifest, 'test', incoming).status, 1);
  assert.match(run(root, 'check', manifest).stdout, /interrupted/);
});

test('REQ-INIT-009/010: 監査保存失敗の中断はcurrent成功でも拒否する', (t) => {
  const { root, dir, manifest, pass } = fixture(t);
  rmSync(join(dir, 'history'), { recursive: true });
  writeFileSync(join(dir, 'history'), 'not a directory');
  const incoming = join(root, 'incoming.json');
  writeFileSync(incoming, JSON.stringify(pass));
  assert.equal(run(root, 'record', manifest, 'test', incoming).status, 1);
  assert.match(run(root, 'check', manifest).stdout, /interrupted/);
});

test('REQ-INIT-009: 壊れたincomingの更新失敗もmarkerを残して過去成功を拒否する', (t) => {
  const { root, manifest } = fixture(t);
  const incoming = join(root, 'incoming.json');
  writeFileSync(incoming, '{"id":');
  assert.equal(run(root, 'record', manifest, 'test', incoming).status, 1);
  assert.match(run(root, 'check', manifest).stdout, /interrupted/);
});

test('REQ-INIT-004/009: 不正manifestと入力・旧results方式を拒否する', (t) => {
  const { root, manifest, check, pass, saveManifest } = fixture(t);
  for (const checks of [[], [check, check], [{ ...check, id: '../escape' }],
    [{ ...check, inputs: [] }], [{ ...check, inputs: ['missing'] }],
    [{ ...check, inputs: ['../outside'] }], [{ ...check, inputs: ['/absolute'] }],
    [{ ...check, inputs: ['src.mjs', 'src.mjs'] }]]) {
    saveManifest(checks);
    assert.equal(run(root, 'check', manifest).status, 1);
  }
  writeFileSync(manifest, JSON.stringify({ checks: [check], results: [pass] }));
  assert.equal(run(root, 'check', manifest).status, 1);
  writeFileSync(manifest, '{');
  assert.equal(run(root, 'check', manifest).status, 1);
  rmSync(manifest);
  assert.equal(run(root, 'check', manifest).status, 1);
});

test('REQ-INIT-011: 非Git project の snapshot/record/check は subprocess 不要', (t) => {
  const { root, manifest, check, pass } = fixture(t);
  const guard = join(root, 'no-process #guard.mjs');
  writeFileSync(guard, `
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
  childProcess[name] = () => { throw new Error('subprocess forbidden: ' + name); };
}
syncBuiltinESMExports();
`);
  const guardURL = pathToFileURL(guard).href;
  const forbidden = spawnSync(process.execPath, ['--import', guardURL, '--input-type=module', '-e',
    "import { spawnSync } from 'node:child_process'; spawnSync('forbidden');"], { encoding: 'utf8' });
  assert.notEqual(forbidden.status, 0);
  assert.match(forbidden.stderr, /subprocess forbidden: spawnSync/);
  const guarded = (...args) => spawnSync(process.execPath, ['--import', guardURL, script, ...args], {
    cwd: root, encoding: 'utf8', env: { ...process.env, PATH: '' },
  });
  const snap = guarded('snapshot', ...check.inputs);
  assert.equal(snap.status, 0, snap.stderr);
  assert.deepEqual(JSON.parse(snap.stdout), pass.inputs);
  const incoming = join(root, 'incoming.json');
  writeFileSync(incoming, JSON.stringify(pass));
  const recorded = guarded('record', manifest, 'test', incoming);
  assert.equal(recorded.status, 0, recorded.stderr);
  const checked = guarded('check', manifest);
  assert.equal(checked.status, 0, checked.stderr);
  assert.equal(checked.stdout.trim(), 'PASS');
});

  function contractFixture(t) {
    const { root } = fixture(t);
    writeFileSync(join(root, 'spec.md'), '| REQ-X-01 | behavior | TEST-X-01 |\n');
    writeFileSync(join(root, 'test.mjs'), '// SDD-TEST: TEST-X-01\n');
    const contract = {
      specs: ['spec.md'], tests: ['test.mjs'],
      links: [{ req: 'REQ-X-01', test: 'TEST-X-01' }],
      inputs: ['spec.md', 'test.mjs', 'src.mjs'],
    };
    const bind = () => { contract.binding = bindContract(root, contract); };
    bind();
    return { root, contract, bind };
  }

  // SDD-TEST: TEST-HARD-TRACE
  test('REQ-HARD-01: explicit trace accepts many-to-many and rejects missing/unknown/duplicate', (t) => {
    const { root, contract, bind } = contractFixture(t);
    const check = () => checkContract(root, contract);
    assert.equal(check().ok, true);
    for (const links of [[], [{ req: 'REQ-UNKNOWN', test: 'TEST-X-01' }],
      [...contract.links, ...contract.links], [{ req: 'REQ-X-01', test: 'TEST-UNKNOWN' }]]) {
      const invalid = { ...contract, links };
      invalid.binding = bindContract(root, invalid);
      assert.equal(checkContract(root, invalid).ok, false, JSON.stringify(links));
    }
    writeFileSync(join(root, 'spec.md'), '| REQ-X-01 | a |\n| REQ-X-01 | b |\n');
    bind();
    assert.equal(check().ok, false);
    writeFileSync(join(root, 'spec.md'), '| REQ-X-01 | a |\n| REQ-X-02 | b |\n');
    contract.links.push({ req: 'REQ-X-02', test: 'TEST-X-01' });
    bind();
    assert.equal(check().ok, true);
    writeFileSync(join(root, 'test.mjs'), '// SDD-TEST: TEST-X-01\n// SDD-TEST: TEST-X-01\n');
    bind();
    assert.equal(check().ok, false);
  });

  // SDD-TEST: TEST-HARD-BDD-TRACE
  // BDD-TEST: SCN-BDD-001 TEST-HARD-BDD-TRACE
  // BDD-TEST: SCN-BDD-002 TEST-HARD-BDD-TRACE
  test('REQ-BDD-002: scenario trace accepts matching REQ/SCN/TEST links and rejects gaps or mismatches', (t) => {
    const { root, contract, bind } = contractFixture(t);
    const spec = [
      '| REQ-X-01 | behavior | acceptance | test |',
      '| SCN-X-01 | REQ-X-01 | Given a valid input | When the action runs | Then the result is visible |',
    ].join('\n');
    const testSource = '// SDD-TEST: TEST-X-01\n// BDD-TEST: SCN-X-01 TEST-X-01\n';
    const check = () => checkContract(root, contract);
    writeFileSync(join(root, 'spec.md'), spec);
    writeFileSync(join(root, 'test.mjs'), testSource);
    bind();
    assert.equal(check().ok, true);

    const rejected = (nextSpec, nextTests) => {
      writeFileSync(join(root, 'spec.md'), nextSpec);
      writeFileSync(join(root, 'test.mjs'), nextTests);
      bind();
      return check();
    };
    assert.equal(rejected(spec, '// SDD-TEST: TEST-X-01\n').ok, false, 'unmapped scenario');
    assert.equal(rejected(spec, '// SDD-TEST: TEST-X-01\n// BDD-TEST: SCN-X-01 TEST-UNKNOWN\n').ok, false,
      'unknown TEST');
    assert.equal(rejected(`${spec}\n${spec.split('\n')[1]}`, testSource).ok, false, 'duplicate scenario');
    assert.equal(rejected(spec, `${testSource}// BDD-TEST: SCN-X-01 TEST-X-01\n`).ok, false,
      'duplicate scenario/TEST link');
    assert.equal(rejected(`${spec}\n| SCN-X-02 | REQ-X-01 | Given | When | |`, testSource).ok, false,
      'malformed scenario row');
    assert.equal(rejected(spec, '// SDD-TEST: TEST-X-01\n// BDD-TEST: SCN-X-01\n').ok, false,
      'malformed scenario marker');
    const otherRequirement = [
      '| REQ-X-01 | behavior | acceptance | test |',
      '| REQ-X-02 | other behavior | acceptance | test |',
      '| SCN-X-01 | REQ-X-01 | Given a valid input | When the action runs | Then the result is visible |',
    ].join('\n');
    contract.links.push({ req: 'REQ-X-02', test: 'TEST-X-02' });
    const wrongTest = [
      '// SDD-TEST: TEST-X-01',
      '// SDD-TEST: TEST-X-02',
      '// BDD-TEST: SCN-X-01 TEST-X-02',
    ].join('\n');
    assert.equal(rejected(otherRequirement, wrongTest).ok, false, 'scenario TEST must link to its requirement');
    assert.equal(rejected('| REQ-X-01 | behavior | acceptance | test |\n',
      '// SDD-TEST: TEST-X-01\n// BDD-TEST: SCN-X-01 TEST-X-01\n').ok, false,
    'scenario markers without a scenario definition');
  });

  // SDD-TEST: TEST-BDD-TABLE-PIPES
  test('REQ-BDD-002: scenario rows accept escaped pipes and an optional final delimiter', async (t) => {
    const { root, contract, bind } = contractFixture(t);
    writeFileSync(join(root, 'test.mjs'), '// SDD-TEST: TEST-X-01\n// BDD-TEST: SCN-X-01 TEST-X-01\n');
    const prefix = '| SCN-X-01 | REQ-X-01 | Given a text stream |';
    const scenarios = [
    ['escaped pipe inside a cell', String.raw`${prefix} Run cat input \| sort | Output is sorted |`, true],
    ['no final delimiter', `${prefix} Run the CLI | Output is sorted`, true],
    ['escaped pipe at the end of the final cell', String.raw`${prefix} Run the CLI | Output ends in \|`, true],
    ['unescaped extra delimiter', `${prefix} Run cat input | sort | Output is sorted |`, false],
    ['escaped pipe cannot supply a missing Then cell', String.raw`${prefix} Run cat input \| sort |`, false],
    ];
    for (const [name, row, expected] of scenarios) {
    await t.test(name, () => {
      writeFileSync(join(root, 'spec.md'), `| REQ-X-01 | behavior | acceptance | test |\n${row}\n`);
      bind();
      const result = checkContract(root, contract);
      assert.equal(result.ok, expected, result.issues.join('\n'));
      if (!expected) assert.deepEqual(result.issues, ['invalid behavior scenario row']);
    });
    }
  });

  // SDD-TEST: TEST-HARD-CHANGE
  test('REQ-HARD-02: new change binds current declarations/inputs and accepts unchanged correct specs', (t) => {
    const { root, contract, bind } = contractFixture(t);
    contract.change = {
      id: 'fix-2', kind: 'bugfix', previousDone: ['done-1'], owner: 'spec.md',
      refs: [{ path: 'spec.md', status: 'unaffected', reason: 'Correct requirement preserved' }],
      impacts: Object.fromEntries(['requirements', 'specification', 'design', 'plan', 'tests', 'api', 'data', 'config']
        .map((area) => [area, { status: 'unaffected', reason: 'Existing behavior preserved' }])),
    };
    bind();
    assert.equal(checkContract(root, contract).ok, true);
    contract.change.kind = 'refactor';
    bind();
    assert.equal(checkContract(root, contract).ok, true);
    for (const mutate of [
      (c) => { c.change.id = 'done-1'; },
      (c) => { delete c.change.impacts.design; },
      (c) => { c.change.refs[0].reason = ''; },
      (c) => { c.change.owner = 'unknown.md'; },
      (c) => { c.inputs = ['test.mjs']; },
      (c) => { c.change.refs.push({ path: 'missing.md', status: 'updated', reason: 'New' }); },
    ]) {
      const invalid = structuredClone(contract);
      mutate(invalid);
      invalid.binding = bindContract(root, { ...invalid, inputs: contract.inputs });
      assert.equal(checkContract(root, invalid).ok, false);
    }
    contract.change.id = 'different';
    assert.equal(checkContract(root, contract).ok, false, 'declaration binding');
    bind();
    writeFileSync(join(root, 'src.mjs'), 'changed without Git');
    assert.equal(checkContract(root, contract).ok, false, 'current input binding');
  });
