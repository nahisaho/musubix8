import { strict as assert } from 'node:assert';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

function tar(args) {
  const p = spawnSync('tar', args);
  if (p.error) throw p.error;
  assert.equal(p.status, 0, p.stderr.toString());
  return p.stdout;
}

export function verifyArchiveEntries(listing, expected) {
  const entries = listing.split(/\r?\n/);
  if (entries.at(-1) === '') entries.pop();
  entries.sort();
  assert.deepEqual(entries, expected.map((file) => `package/${file}`).sort(), 'actual archive files differ from allowlist');
}

export function checkPackage(root, manifest, version) {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  assert.equal(pkg.version, version, 'package version differs from requested version');
  assert.equal(pkg.name, 'musubix8', 'unexpected package identity');
  assert.notEqual(pkg.private, true, 'private gate still enabled');
  assert.equal(pkg.license, 'MIT', 'package license must be MIT');
  const packs = JSON.parse(readFileSync(manifest, 'utf8'));
  assert.equal(packs.length, 1, 'one packed package required');
  const [pack] = packs;
  assert.equal(pack.name, pkg.name, 'packed package identity differs');
  assert.equal(pack.version, version, 'packed version differs');
  assert.equal(pack.filename, `${pkg.name}-${version}.tgz`, 'unexpected tarball filename');
  const archive = resolve(dirname(manifest), pack.filename);
  const expected = ['LICENSE', 'README.md', 'README-ja.md', 'package.json', 'bin/musubix.mjs',
    'docs/application-development-guide-ja.md'];
  const skills = ['sdd-tdd', 'existing-code-requirements', 'technical-writing'];
  const walk = (path) => {
    for (const name of readdirSync(resolve(root, path)).sort()) {
      const file = `${path}/${name}`;
      const stat = lstatSync(resolve(root, file));
      assert.ok(!stat.isSymbolicLink(), `symlink in package files: ${file}`);
      if (stat.isDirectory()) walk(file);
      else {
        assert.ok(stat.isFile(), `unsupported package file: ${file}`);
        expected.push(file);
      }
    }
  };
  for (const skill of skills) walk(`.github/skills/${skill}`);
  expected.sort();
  assert.deepEqual(pack.files.map((file) => file.path).sort(), expected, 'pack metadata files differ from allowlist');
  verifyArchiveEntries(tar(['-tzf', archive]).toString('utf8'), expected);
  const license = readFileSync(resolve(root, 'LICENSE'));
  for (const skill of skills) {
    assert.deepEqual(readFileSync(resolve(root, `.github/skills/${skill}/LICENSE`)), license, 'Skill license differs');
  }
  for (const file of expected) {
    assert.deepEqual(tar(['-xOzf', archive, `package/${file}`]), readFileSync(resolve(root, file)),
      `packed content differs: ${file}`);
  }
  return archive;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 4) {
    console.error('usage: check-package.mjs <npm-pack.json> <expected-version>');
    process.exitCode = 1;
  } else console.log(checkPackage(process.cwd(), process.argv[2], process.argv[3]));
}
