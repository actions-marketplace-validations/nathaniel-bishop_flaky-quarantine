import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { emptyState, type State } from '../src/rules.js';
import { gitStore } from '../src/store.js';

let dir: string;
const git = (cwd: string, ...args: string[]): string => {
  const done = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (done.status !== 0) throw new Error(`git ${args.join(' ')}: ${done.stderr}`);
  return done.stdout.trim();
};
const stateOf = (id: string): State => ({
  version: 1,
  tests: { [id]: { events: [{ at: '2026-12-01T00:00:00.000Z', kind: 'flaky', sha: 's1', branch: 'main', job: 'j' }] } },
});

/** A clone of the remote with one commit of its own checked out. */
function clone(name: string): string {
  const path = join(dir, name);
  git(dir, 'clone', '--quiet', join(dir, 'remote.git'), name);
  git(path, 'config', 'user.name', 'Test');
  git(path, 'config', 'user.email', 'test@example.com');
  git(path, 'checkout', '--quiet', '-B', 'main');
  writeFileSync(join(path, 'file.txt'), name);
  git(path, 'add', 'file.txt');
  git(path, 'commit', '--quiet', '-m', 'work');
  return path;
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'flaky-quarantine-store-'));
  git(dir, 'init', '--quiet', '--bare', 'remote.git');
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it('keeps the state on a branch of the remote, and leaves the working tree alone', () => {
  const one = clone('one');
  const store = gitStore(one, 'origin', 'flaky-tests');
  expect(store.load()).toEqual({ state: emptyState() });

  expect(store.save(stateOf('a'), undefined, 'first')).toBe(true);
  const loaded = store.load();
  expect(loaded.state).toEqual(stateOf('a'));
  expect(loaded.base).toMatch(/^[0-9a-f]{40}$/);

  expect(git(one, 'status', '--porcelain')).toBe('');
  expect(git(one, 'rev-parse', '--abbrev-ref', 'HEAD')).toBe('main');
  expect(git(join(dir, 'remote.git'), 'log', '--format=%s', 'flaky-tests')).toBe('first');
});

it('refuses a save on top of a state that has moved on, and takes it once loaded again', () => {
  const one = gitStore(join(dir, 'one'), 'origin', 'flaky-tests');
  const two = gitStore(clone('two'), 'origin', 'flaky-tests');
  const seenByOne = one.load();
  const seenByTwo = two.load();

  expect(one.save(stateOf('b'), seenByOne.base, 'from one')).toBe(true);
  expect(two.save(stateOf('c'), seenByTwo.base, 'from two')).toBe(false);
  expect(two.load().state).toEqual(stateOf('b'));
  expect(two.save(stateOf('c'), two.load().base, 'from two')).toBe(true);
  expect(one.load().state).toEqual(stateOf('c'));
  expect(git(join(dir, 'remote.git'), 'log', '--format=%s', 'flaky-tests').split('\n')).toEqual(['from two', 'from one', 'first']);
  // Reading the state has not made the full clones shallow ones.
  expect(git(join(dir, 'one'), 'rev-parse', '--is-shallow-repository')).toBe('false');
});

it('keeps a state of more than a megabyte', () => {
  const store = gitStore(join(dir, 'one'), 'origin', 'large');
  const large: State = { version: 1, tests: {} };
  for (let n = 0; n < 3000; n++) large.tests[`test ${n} ${'x'.repeat(300)}`] = stateOf('a').tests.a!;
  expect(JSON.stringify(large).length).toBeGreaterThan(1024 * 1024);
  expect(store.save(large, undefined, 'large')).toBe(true);
  expect(store.load().state).toEqual(large);
});

it('refuses a second first save', () => {
  const one = gitStore(join(dir, 'one'), 'origin', 'other-branch');
  const two = gitStore(join(dir, 'two'), 'origin', 'other-branch');
  expect(one.save(stateOf('a'), undefined, 'one')).toBe(true);
  expect(two.save(stateOf('b'), undefined, 'two')).toBe(false);
});

it('throws where the remote cannot be reached', () => {
  expect(() => gitStore(join(dir, 'one'), 'nowhere', 'flaky-tests').load()).toThrow(/git ls-remote/);
});
