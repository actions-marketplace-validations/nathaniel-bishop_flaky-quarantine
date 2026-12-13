/** How a test ended in one run. `flaky`: it failed, then passed on a retry within the run. */
export type Outcome = 'passed' | 'failed' | 'flaky' | 'skipped';
/** Each test of a run, by id. */
export type Results = Map<string, Outcome>;
/** A test's id: where it is declared (a file or a class; path separators as `/`), then its name. */
export declare function testId(scope: string, name: string): string;
/** The worse of two outcomes: failed, then flaky, then passed, then skipped. */
export declare function worse(a: Outcome, b: Outcome): Outcome;
/** The JSON report: `{ "tests": [{ "id": "…", "outcome": "passed" | "failed" | "flaky" | "skipped" }] }`. */
export declare function parseJson(text: string): Array<[id: string, outcome: Outcome]>;
export interface Reports {
    results: Results;
    /** The files read. */
    files: string[];
    /** Files left unread: last written before `since`, so by an earlier run. */
    stale: string[];
}
/** The files that `patterns` name, from `cwd`: globs, which never look into node_modules or .git, or a path as it is. */
export declare function expand(patterns: readonly string[], cwd: string): string[];
/**
 * Reads the report files that match `patterns`: `.json` as the JSON report, anything else as JUnit. A file last
 * written before `since` is left unread.
 */
export declare function readReports(patterns: readonly string[], cwd: string, since: number, duplicatesAreRetries: boolean): Reports;
