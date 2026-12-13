// A Vitest reporter that writes the run's results as flaky-quarantine's JSON report. Vitest's own JUnit reporter writes a
// test that passed on a retry as a plain pass; this keeps it as `flaky`.
//
//   reporters: ['default', ['flaky-quarantine/vitest', { outputFile: 'reports/flaky-quarantine.json' }]]
import { relative, resolve } from 'node:path';
import { writeJson } from './json.js';
import { testId } from './results.js';
/**
 * Each test of the modules and how it ended; a file's id is its path from `root`, as in Vitest's JUnit report. A file
 * that could not be loaded and a suite whose hook threw are failures of no one test: they are written as that report
 * writes them, so that they are never missing from a run whose other failures are quarantined.
 */
export function resultsOf(modules, root) {
    const out = [];
    for (const module of modules) {
        const file = relative(root, module.moduleId).replaceAll('\\', '/');
        if (module.errors().length > 0)
            out.push({ id: testId(file, file), outcome: 'failed' });
        for (const suite of module.children.allSuites()) {
            if (suite.errors().length > 0)
                out.push({ id: testId(file, suite.fullName), outcome: 'failed' });
        }
        for (const test of module.children.allTests()) {
            const state = test.result().state;
            if (state === 'pending')
                continue;
            const outcome = state === 'passed' && test.diagnostic()?.flaky ? 'flaky' : state;
            out.push({ id: testId(file, test.fullName), outcome });
        }
    }
    return out;
}
export default class FlakyQuarantineReporter {
    options;
    root = process.cwd();
    constructor(options = {}) {
        this.options = options;
    }
    onInit(vitest) {
        this.root = vitest.config.root;
    }
    onTestRunEnd(modules) {
        const file = resolve(this.root, this.options.outputFile ?? 'flaky-quarantine-results.json');
        writeJson(file, { tests: resultsOf(modules, this.root) });
    }
}
