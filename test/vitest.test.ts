import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { parseJUnit } from '../src/junit.js';
import { parseJson, type Outcome } from '../src/results.js';

let out: string;

beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), 'flaky-quarantine-vitest-'));
  // A real Vitest run of the fixture project, outside this one: its own process, none of this run's settings.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('VITEST')));
  const root = join(import.meta.dirname, 'fixtures', 'vitest');
  const done = spawnSync(process.execPath, [join('node_modules', 'vitest', 'vitest.mjs'), 'run', '--root', root], {
    cwd: join(import.meta.dirname, '..'),
    env: { ...env, FLAKY_OUT: out },
    encoding: 'utf8',
  });
  if (done.status !== 1) throw new Error(`expected the fixture run to fail with 1, got ${done.status}:\n${done.stdout}\n${done.stderr}`);
});
afterAll(() => rmSync(out, { recursive: true, force: true }));

type Result = [id: string, outcome: Outcome];
const ours = (): Result[] => parseJson(readFileSync(join(out, 'flaky-quarantine.json'), 'utf8'));
const junit = (): Result[] => parseJUnit(readFileSync(join(out, 'junit.xml'), 'utf8'));
const of = (file: string, results: Result[]): Result[] => results.filter(([id]) => id.startsWith(`${file} > `));

it('writes each test of a Vitest run, one that passed on a retry as flaky', () => {
  expect(of('sample.fixture.ts', ours())).toEqual([
    ['sample.fixture.ts > sample > passes', 'passed'],
    ['sample.fixture.ts > sample > fails on its first try', 'flaky'],
    ['sample.fixture.ts > sample > fails every try', 'failed'],
    ['sample.fixture.ts > sample > is skipped', 'skipped'],
  ]);
});

it("names the tests as Vitest's JUnit report does, which has the flaky one as passed", () => {
  expect(of('sample.fixture.ts', junit())).toEqual([
    ['sample.fixture.ts > sample > passes', 'passed'],
    ['sample.fixture.ts > sample > fails on its first try', 'passed'],
    ['sample.fixture.ts > sample > fails every try', 'failed'],
    ['sample.fixture.ts > sample > is skipped', 'skipped'],
  ]);
});

it('writes a file that cannot be loaded and a suite whose hook threw as failures, as the JUnit report does', () => {
  const failed = (results: Result[]): string[] => results.filter(([, outcome]) => outcome === 'failed').map(([id]) => id).sort();
  expect(failed(ours())).toEqual([
    'broken.fixture.ts > broken.fixture.ts',
    'hook.fixture.ts > with a hook that throws',
    'sample.fixture.ts > sample > fails every try',
  ]);
  expect(failed(junit())).toEqual(failed(ours()));
});
