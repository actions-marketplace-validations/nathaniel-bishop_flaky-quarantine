// A run's test results, read from its report files: JUnit XML, or flaky-quarantine's own JSON for a runner whose JUnit
// leaves retries out (./vitest.ts writes it).
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseJUnit } from './junit.js';
const OUTCOMES = ['passed', 'failed', 'flaky', 'skipped'];
const RANK = { skipped: 0, passed: 1, flaky: 2, failed: 3 };
/** A test's id: where it is declared (a file or a class; path separators as `/`), then its name. */
export function testId(scope, name) {
    const where = scope.replaceAll('\\', '/');
    return where === '' ? name : `${where} > ${name}`;
}
/** The worse of two outcomes: failed, then flaky, then passed, then skipped. */
export function worse(a, b) {
    return RANK[b] > RANK[a] ? b : a;
}
/** The JSON report: `{ "tests": [{ "id": "…", "outcome": "passed" | "failed" | "flaky" | "skipped" }] }`. */
export function parseJson(text) {
    const tests = JSON.parse(text).tests;
    if (!Array.isArray(tests))
        throw new Error('expected { "tests": [...] }');
    return tests.map((test) => {
        if (typeof test.id !== 'string' || typeof test.outcome !== 'string' || !OUTCOMES.includes(test.outcome)) {
            throw new Error(`not a test result: ${JSON.stringify(test)}`);
        }
        return [test.id, test.outcome];
    });
}
/** The files that `patterns` name, from `cwd`: globs, which never look into node_modules or .git, or a path as it is. */
export function expand(patterns, cwd) {
    const exclude = (name) => name === 'node_modules' || name === '.git';
    const files = patterns.flatMap((pattern) => {
        const found = globSync(pattern, { cwd, exclude });
        return found.length === 0 && existsSync(resolve(cwd, pattern)) ? [pattern] : found;
    });
    return [...new Set(files)];
}
/**
 * Reads the report files that match `patterns`: `.json` as the JSON report, anything else as JUnit. A file last
 * written before `since` is left unread.
 */
export function readReports(patterns, cwd, since, duplicatesAreRetries) {
    const reports = { results: new Map(), files: [], stale: [] };
    for (const file of expand(patterns, cwd)) {
        const path = resolve(cwd, file);
        const stat = statSync(path);
        if (!stat.isFile())
            continue;
        if (stat.mtimeMs < since) {
            reports.stale.push(file);
            continue;
        }
        const text = readFileSync(path, 'utf8');
        try {
            for (const [id, outcome] of file.endsWith('.json') ? parseJson(text) : parseJUnit(text, duplicatesAreRetries)) {
                // Where two results share an id the worse one stands: two tests that cannot be told apart are never taken
                // for one flaky test, which would hide the one that fails.
                reports.results.set(id, worse(reports.results.get(id) ?? outcome, outcome));
            }
        }
        catch (error) {
            throw new Error(`${file}: ${error.message}`);
        }
        reports.files.push(file);
    }
    return reports;
}
