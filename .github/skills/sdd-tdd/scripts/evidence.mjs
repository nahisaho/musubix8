import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
export const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
export const validId = (id) => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id);

export function inside(root, path) {
  const file = realpathSync(resolve(root, path));
  const rel = relative(realpathSync(root), file);
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error(`path is outside the project: ${path}`);
  }
  return file;
}

export function snapshot(root, paths, read = readFileSync) {
  if (!Array.isArray(paths) || paths.length === 0 || paths.some((p) => !nonempty(p)) ||
      new Set(paths).size !== paths.length) {
    throw new Error('inputs must be a non-empty list of unique paths');
  }
  const hashes = {};
  for (const path of paths) {
    if (isAbsolute(path)) throw new Error(`absolute input: ${path}`);
    const file = inside(root, path);
    if (!statSync(file).isFile()) throw new Error(`input is not a file: ${path}`);
    Object.defineProperty(hashes, path, {
      value: createHash('sha256').update(read(file)).digest('hex'),
      enumerable: true,
    });
  }
  return hashes;
}

function manifestAt(root, path, read = readFileSync) {
  const file = inside(root, path);
  const manifest = JSON.parse(read(file));
  if (!isObject(manifest) || Object.hasOwn(manifest, 'results') ||
      !Array.isArray(manifest.checks) || manifest.checks.length === 0) {
    throw new Error('invalid manifest (legacy results are not supported)');
  }
  const ids = new Set();
  for (const check of manifest.checks) {
    if (!isObject(check) || !validId(check.id) || !nonempty(check.command) || ids.has(check.id)) {
      throw new Error('invalid or duplicate check');
    }
    if (Object.hasOwn(check, 'nodeTests') &&
        (!Array.isArray(check.nodeTests) || check.nodeTests.length === 0 ||
         check.nodeTests.some((name) => !nonempty(name)) ||
         new Set(check.nodeTests).size !== check.nodeTests.length)) {
      throw new Error(`${check.id}: nodeTests must be a non-empty list of unique names`);
    }
    ids.add(check.id);
  }
  let scenarios;
  if (Object.hasOwn(manifest, 'scenarios')) {
    if (!Array.isArray(manifest.scenarios) || manifest.scenarios.length === 0) {
      throw new Error('invalid scenarios');
    }
    const scenarioIds = new Set();
    for (const scenario of manifest.scenarios) {
      if (!isObject(scenario) || typeof scenario.id !== 'string' ||
          !/^SCN-[A-Za-z0-9_-]+$/.test(scenario.id) || scenarioIds.has(scenario.id) ||
          !Array.isArray(scenario.checks) || scenario.checks.length === 0 ||
          new Set(scenario.checks).size !== scenario.checks.length ||
          scenario.checks.some((id) => !ids.has(id))) {
        throw new Error('invalid or duplicate scenario/check mapping');
      }
      scenarioIds.add(scenario.id);
    }
    scenarios = manifest.scenarios;
  }
  return { file, checks: manifest.checks, scenarios };
}

function checkNodeReport(root, names, report, read) {
  if (!isObject(report) || !nonempty(report.path) || isAbsolute(report.path) ||
      typeof report.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(report.sha256)) {
    throw new Error('missing or invalid Node test report reference');
  }
  const file = inside(root, report.path);
  if (!statSync(file).isFile()) throw new Error('Node test report is not a file');
  const data = read(file);
  if (createHash('sha256').update(data).digest('hex') !== report.sha256) {
    throw new Error('changed Node test report');
  }
  const observed = JSON.parse(data);
  if (!isObject(observed) || observed.format !== 'musubix-node-test-v1' ||
      observed.success !== true || !Array.isArray(observed.tests) ||
      observed.tests.some((name) => typeof name !== 'string')) {
    throw new Error('unsuccessful or incomplete Node test report');
  }
  const counts = new Map();
  for (const name of observed.tests) counts.set(name, (counts.get(name) ?? 0) + 1);
  const missing = names.filter((name) => counts.get(name) !== 1);
  if (missing.length) {
    throw new Error(`Node tests did not pass exactly once: ${JSON.stringify(missing)}`);
  }
}

export function checkManifest(root, path) {
  const issues = [];
  const io = { files: 0, bytes: 0 };
  const read = (file) => {
    const data = readFileSync(file);
    io.files++;
    io.bytes += data.length;
    return data;
  };
  try {
    const { file, checks, scenarios } = manifestAt(root, path, read);
    const scopes = new Map(checks.map(({ id }) => [id, new Set()]));
    for (const { id, checks: linkedChecks } of scenarios ?? []) {
      for (const check of linkedChecks) scopes.get(check).add(id);
    }
    const checkStatuses = new Map();
    for (const check of checks) {
      let status = 'unverified';
      try {
        const current = join(dirname(file), 'current', `${check.id}.json`);
        if (existsSync(join(dirname(file), 'current', `${check.id}.pending`))) {
          throw new Error('interrupted or active update');
        }
        if (!existsSync(current)) throw new Error('missing current result');
        status = 'fail';
        const result = JSON.parse(read(inside(root, current)));
        if (!isObject(result) || result.id !== check.id) {
          status = 'fail';
          throw new Error('invalid result');
        }
        if (result.status === 'incomplete' && result.executed === false) {
          status = 'unverified';
          throw new Error('unexecuted or incomplete');
        }
        if (result.command !== check.command) {
          status = 'stale';
          throw new Error('changed command');
        }
        const scope = scopes.get(check.id);
        if (scenarios && result.executed === true && (scope.size || Object.hasOwn(result, 'scenarios'))) {
          const recorded = result.scenarios;
          if (!Array.isArray(recorded) || recorded.length !== scope.size ||
              new Set(recorded).size !== scope.size || recorded.some((id) => !scope.has(id))) {
            status = 'stale';
            throw new Error('stale or missing scenario bindings');
          }
        }
        let inputs;
        if (result.executed === true && isObject(result.inputs)) {
          try {
            inputs = snapshot(root, check.inputs, read);
          } catch (error) {
            status = 'stale';
            throw error;
          }
          if (Object.keys(result.inputs).length !== Object.keys(inputs).length ||
              Object.keys(inputs).some((p) => result.inputs[p] !== inputs[p])) {
            status = 'stale';
            throw new Error('stale or missing input hashes');
          }
        }
        if (result.status !== 'pass' || result.executed !== true ||
            result.exitCode !== 0 || result.skipped !== 0) {
          status = result.status === 'fail' ? 'fail' : 'unverified';
          throw new Error('failed, skipped, unexecuted or changed command');
        }
        if (!isObject(result.inputs)) {
          status = 'stale';
          throw new Error('stale or missing input hashes');
        }
        if (check.nodeTests) {
          status = 'unverified';
          checkNodeReport(root, check.nodeTests, result.nodeReport, read);
        }
        if (existsSync(join(dirname(file), 'current', `${check.id}.pending`))) {
          throw new Error('interrupted or active update');
        }
        status = 'pass';
      } catch (error) {
        issues.push(`${check.id}: ${error.message}`);
      }
      checkStatuses.set(check.id, status);
    }
    if (scenarios) {
      const scenarioResults = scenarios.map(({ id, checks: linkedChecks }) => {
        const statuses = linkedChecks.map((check) => checkStatuses.get(check));
        const status = statuses.includes('stale') ? 'stale' :
          statuses.includes('fail') ? 'fail' :
            statuses.includes('unverified') ? 'unverified' : 'pass';
        if (status !== 'pass') issues.push(`${id}: ${status}`);
        return { id, status, checks: linkedChecks };
      });
      return { ok: issues.length === 0, issues, io, scenarios: scenarioResults };
    }
  } catch (error) {
    issues.push(error.message);
  }
  return { ok: issues.length === 0, issues, io };
}

export function record(root, manifest, id, incoming) {
  const { file, checks } = manifestAt(root, manifest);
  if (!checks.some((c) => c.id === id)) throw new Error('unknown check');
  const dir = dirname(file);
  mkdirSync(join(dir, 'current'), { recursive: true });
  const currentDir = inside(root, join(dir, 'current'));
  const pending = join(currentDir, `${id}.pending`);
  writeFileSync(pending, 'update in progress\n', { flag: 'wx' });
  // Failures deliberately retain the marker; recovery requires explicit inspection.
  const data = readFileSync(inside(root, incoming));
  const result = JSON.parse(data);
  if (!isObject(result) || result.id !== id) throw new Error('invalid result id');
  mkdirSync(join(dir, 'history'), { recursive: true });
  const history = inside(root, join(dir, 'history'));
  const current = join(currentDir, `${id}.json`);
  if (existsSync(current)) {
    const old = readFileSync(inside(root, current));
    writeFileSync(join(history, `${id}-${randomUUID()}-previous.json`), old, { flag: 'wx' });
  }
  writeFileSync(join(history, `${id}-${randomUUID()}-incoming.json`), data, { flag: 'wx' });
  if (existsSync(current)) inside(root, current);
  writeFileSync(current, data);
  unlinkSync(pending);
}

function main(args) {
  const [action, ...rest] = args;
  if (action === 'snapshot') {
    console.log(JSON.stringify(snapshot(process.cwd(), rest), null, 2));
  } else if (action === 'check' && (rest.length === 1 || (rest.length === 2 && rest[1] === '--json'))) {
    const result = checkManifest(process.cwd(), rest[0]);
    const scenarios = result.scenarios?.map(({ id, status }) => `${id}: ${status.toUpperCase()}`).join('\n');
    console.log(rest[1] === '--json' ? JSON.stringify(result) :
      [result.ok ? 'PASS' : 'INCOMPLETE', scenarios,
        result.ok ? '' : result.issues.join('\n')].filter(Boolean).join('\n'));
    if (!result.ok) process.exitCode = 1;
  } else if (action === 'record' && rest.length === 3) {
    record(process.cwd(), ...rest);
    console.log('RECORDED');
  } else {
    throw new Error('usage: evidence.mjs snapshot <input>... | check <manifest.json> [--json] | record <manifest.json> <check-id> <incoming.json>');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}
