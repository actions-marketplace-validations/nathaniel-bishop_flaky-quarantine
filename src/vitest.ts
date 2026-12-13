// A Vitest reporter that writes the run's results as flaky-quarantine's JSON report. Vitest's own JUnit reporter writes a
// test that passed on a retry as a plain pass; this keeps it as `flaky`.
//
//   reporters: ['default', ['flaky-quarantine/vitest', { outputFile: 'reports/flaky-quarantine.json' }]]
import { relative, resolve } from 'node:path';
import type { Reporter, TestModule, Vitest } from 'vitest/node';
import { writeJson } from './json.js';
import { testId, type Outcome } from './results.js';

export interface Options {
  /** Where the report is written, from Vitest's root. Default: `flaky-quarantine-results.json` (not `flaky-quarantine.json`, which is the config). */
  outputFile?: string;
}

/**
 * Each test of the modules and how it ended; a file's id is its path from `root`, as in Vitest's JUnit report. A file
 * that could not be loaded and a suite whose hook threw are failures of no one test: they are written as that report
 * writes them, so that they are never missing from a run whose other failures are quarantined.
 */
export function resultsOf(modules: Iterable<TestModule>, root: string): Array<{ id: string; outcome: Outcome }> {
  const out: Array<{ id: string; outcome: Outcome }> = [];
  for (const module of modules) {
    const file = relative(root, module.moduleId).replaceAll('\\', '/');
    if (module.errors().length > 0) out.push({ id: testId(file, file), outcome: 'failed' });
    for (const suite of module.children.allSuites()) {
      if (suite.errors().length > 0) out.push({ id: testId(file, suite.fullName), outcome: 'failed' });
    }
    for (const test of module.children.allTests()) {
      const state = test.result().state;
      if (state === 'pending') continue;
      const outcome: Outcome = state === 'passed' && test.diagnostic()?.flaky ? 'flaky' : state;
      out.push({ id: testId(file, test.fullName), outcome });
    }
  }
  return out;
}

export default class FlakyQuarantineReporter implements Reporter {
  private root = process.cwd();

  constructor(private readonly options: Options = {}) {}

  onInit(vitest: Vitest): void {
    this.root = vitest.config.root;
  }

  onTestRunEnd(modules: ReadonlyArray<TestModule>): void {
    const file = resolve(this.root, this.options.outputFile ?? 'flaky-quarantine-results.json');
    writeJson(file, { tests: resultsOf(modules, this.root) });
  }
}
