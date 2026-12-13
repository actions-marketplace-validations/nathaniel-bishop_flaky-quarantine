import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { DEFAULTS } from '../src/config.js';
import { writeJson } from '../src/json.js';
import { observe, readObservations, resultsOf } from '../src/observations.js';
import type { Outcome } from '../src/results.js';
import { record, type State } from '../src/rules.js';

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'flaky-quarantine-observations-'));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const NOW = new Date('2026-12-01T00:00:00.000Z');
const results = new Map<string, Outcome>([
  ['failed', 'failed'],
  ['flaky', 'flaky'],
  ['known', 'passed'],
  ['unknown', 'passed'],
  ['skipped', 'skipped'],
]);
const state: State = { version: 1, tests: { known: { events: [] } } };

it('keeps every failed and flaky test, and a pass only where the state holds the test', () => {
  expect(observe(results, state, 'ci/test', NOW)).toEqual({
    version: 1,
    job: 'ci/test',
    at: '2026-12-01T00:00:00.000Z',
    tests: { failed: 'failed', flaky: 'flaky', known: 'passed' },
  });
});

it('leaves the passes out when the state could not be read', () => {
  expect(observe(results, undefined, 'ci/test', NOW).tests).toEqual({ failed: 'failed', flaky: 'flaky' });
});

it('leaves out nothing that recording needs: recording the observations is recording the results', () => {
  const at = NOW.toISOString();
  const known: State = {
    version: 1,
    tests: {
      known: { events: [{ at, kind: 'failed', sha: 's', branch: 'main', job: 'ci/test' }] },
      failed: { events: [{ at, kind: 'failed', sha: 'other', branch: 'main', job: 'ci/test' }] },
    },
  };
  const run = { sha: 's', branch: 'main', job: 'ci/test' };
  const observed = resultsOf(observe(results, known, run.job, NOW));
  expect(record(known, observed, run, DEFAULTS, NOW)).toEqual(record(known, results, run, DEFAULTS, NOW));
});

it('writes a file, making its folder, and reads it back as results', () => {
  const path = join(dir, 'deep', 'er', 'observations.json');
  writeJson(path, observe(results, state, 'ci/test', NOW));
  const read = readObservations(path);
  expect(read.job).toBe('ci/test');
  expect(resultsOf(read)).toEqual(new Map([['failed', 'failed'], ['flaky', 'flaky'], ['known', 'passed']]));
  expect(JSON.parse(readFileSync(path, 'utf8')).version).toBe(1);
});

it('refuses a file that is not one, and says why', () => {
  const bad = (content: unknown): () => unknown => {
    const path = join(dir, 'bad.json');
    writeFileSync(path, JSON.stringify(content));
    return () => readObservations(path);
  };
  const good = { version: 1, job: 'j', at: NOW.toISOString(), tests: {} };
  expect(bad(good)).not.toThrow();
  expect(bad(null)).toThrow('not a flaky-quarantine observation file');
  expect(bad({ ...good, version: 2 })).toThrow('not a flaky-quarantine observation file');
  expect(bad({ ...good, job: '' })).toThrow('no "job"');
  expect(bad({ ...good, at: 'yesterday' })).toThrow('no "at"');
  expect(bad({ ...good, tests: [] })).toThrow('no "tests"');
  expect(bad({ ...good, tests: { a: 'skipped' } })).toThrow('not an outcome for "a": "skipped"');
});
