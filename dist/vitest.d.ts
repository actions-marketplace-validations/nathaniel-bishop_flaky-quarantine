import type { Reporter, TestModule, Vitest } from 'vitest/node';
import { type Outcome } from './results.js';
export interface Options {
    /** Where the report is written, from Vitest's root. Default: `flaky-quarantine-results.json` (not `flaky-quarantine.json`, which is the config). */
    outputFile?: string;
}
/**
 * Each test of the modules and how it ended; a file's id is its path from `root`, as in Vitest's JUnit report. A file
 * that could not be loaded and a suite whose hook threw are failures of no one test: they are written as that report
 * writes them, so that they are never missing from a run whose other failures are quarantined.
 */
export declare function resultsOf(modules: Iterable<TestModule>, root: string): Array<{
    id: string;
    outcome: Outcome;
}>;
export default class FlakyQuarantineReporter implements Reporter {
    private readonly options;
    private root;
    constructor(options?: Options);
    onInit(vitest: Vitest): void;
    onTestRunEnd(modules: ReadonlyArray<TestModule>): void;
}
