// Where the state is kept: one JSON file on a branch of its own in the repository, so there is no server to run and
// every change to it is a commit. Written with git's plumbing: the working tree and the index are never touched.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { toJson, writeJson } from './json.js';
import { emptyState, type State } from './rules.js';

export interface Loaded {
  state: State;
  /** What the state was read from: `save` writes only on top of this. */
  base?: string;
}

export interface Store {
  /** Throws where the state cannot be reached. */
  load(): Loaded;
  /** Saves on top of `base`. False where the state has moved on since it was loaded: load again and retry. */
  save(state: State, base: string | undefined, message: string): boolean;
}

export const STATE_FILE = 'state.json';

function parseState(text: string): State {
  const state = JSON.parse(text) as State;
  if (state.version !== 1 || typeof state.tests !== 'object') throw new Error('not a flaky-quarantine state');
  return state;
}

/** The state in a local file: for a store of your own (a cache, a bucket), and for trying things out. */
export function fileStore(path: string): Store {
  return {
    load: () => ({ state: existsSync(path) ? parseState(readFileSync(path, 'utf8')) : emptyState() }),
    save: (state) => {
      writeJson(path, state);
      return true;
    },
  };
}

const IDENTITY = {
  GIT_AUTHOR_NAME: 'flaky-quarantine',
  GIT_AUTHOR_EMAIL: 'flaky-quarantine@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'flaky-quarantine',
  GIT_COMMITTER_EMAIL: 'flaky-quarantine@users.noreply.github.com',
};

const FETCH_TRIES = 5;

/** The state on `branch` of `remote`, from the repository at `cwd`. */
export function gitStore(cwd: string, remote: string, branch: string): Store {
  const ref = `refs/heads/${branch}`;
  const git = (args: string[], input?: string): { ok: boolean; status: number | null; out: string; err: string } => {
    // No limit on the output: the state is read from git's, and may be large.
    const done = spawnSync('git', args, { cwd, input, encoding: 'utf8', maxBuffer: Infinity, env: { ...process.env, ...IDENTITY } });
    if (done.error) throw done.error;
    return { ok: done.status === 0, status: done.status, out: done.stdout.trim(), err: done.stderr.trim() };
  };
  const must = (args: string[], input?: string): string => {
    const done = git(args, input);
    if (!done.ok) throw new Error(`git ${args[0]}: ${done.err || `exit ${done.status}`}`);
    return done.out;
  };

  return {
    load() {
      const listed = git(['ls-remote', '--exit-code', remote, ref]);
      if (listed.status === 2) return { state: emptyState() }; // no such branch yet
      if (!listed.ok) throw new Error(`git ls-remote: ${listed.err || `exit ${listed.status}`}`);
      // The latest commit is enough, but a shallow fetch into a full clone would make it a shallow one: only where
      // the clone is shallow already, as a CI's checkout is.
      const depth = git(['rev-parse', '--is-shallow-repository']).out === 'true' ? ['--depth=1'] : [];
      const fetch = (): ReturnType<typeof git> => git(['fetch', '--quiet', ...depth, remote, ref]);
      let fetched = fetch();
      // Another run in this clone (a monorepo's packages, tested side by side) holds git's lock for a moment.
      for (let tries = 1; !fetched.ok && /\.lock\b/.test(fetched.err) && tries < FETCH_TRIES; tries++) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250 * tries);
        fetched = fetch();
      }
      if (!fetched.ok) throw new Error(`git fetch: ${fetched.err || `exit ${fetched.status}`}`);
      const base = must(['rev-parse', 'FETCH_HEAD']);
      return { state: parseState(must(['show', `${base}:${STATE_FILE}`])), base };
    },
    save(state, base, message) {
      const blob = must(['hash-object', '-w', '--stdin'], toJson(state));
      const tree = must(['mktree'], `100644 blob ${blob}\t${STATE_FILE}\n`);
      const commit = must(['commit-tree', tree, ...(base === undefined ? [] : ['-p', base]), '-m', message]);
      // No force: where the branch has moved since `base`, the push is refused and the caller loads again.
      const pushed = git(['push', '--porcelain', remote, `${commit}:${ref}`]);
      if (pushed.ok) return true;
      if (/\[rejected\]|non-fast-forward|fetch first/.test(`${pushed.out}\n${pushed.err}`)) return false;
      throw new Error(`git push: ${pushed.err || pushed.out || `exit ${pushed.status}`}`);
    },
  };
}
