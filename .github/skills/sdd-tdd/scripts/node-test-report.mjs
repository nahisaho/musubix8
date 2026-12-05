import { resolve } from 'node:path';

export default async function* nodeTestReport(source) {
  const passes = [];
  let casePasses = 0;
  let summary;
  for await (const { type, data } of source) {
    if (type === 'test:pass' && data.details?.type === 'test' &&
        data.skip === undefined && data.todo === undefined) {
      passes.push(data);
    } else if (type === 'test:summary') {
      if (data.file) {
        casePasses += data.counts.passed;
      } else {
        summary = data;
      }
    }
  }
  // An isolated file with no matching cases can still emit a passing file wrapper.
  const tests = passes.filter(({ file, name, nesting, line, column, entryFile }) =>
    entryFile || !(nesting === 0 && line === 1 && column === 1 && resolve(name) === file))
    .map(({ name }) => name);
  const success = summary?.success === true && summary.counts.skipped === 0 &&
    summary.counts.todo === 0 && tests.length === casePasses;
  yield `${JSON.stringify({ format: 'musubix-node-test-v1', success, tests })}\n`;
}
