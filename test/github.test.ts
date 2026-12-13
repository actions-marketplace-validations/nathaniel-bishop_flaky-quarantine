import { expect, it } from 'vitest';
import { DEFAULTS, type Config } from '../src/config.js';
import { gitHub, issueKeeper, issueTitle, LABEL } from '../src/github.js';
import type { Event, State } from '../src/rules.js';
import { fakeGitHub } from './fake-github.js';

const config: Config = { ...DEFAULTS, issues: true };
const flake = (branch = 'main'): Event => ({
  at: '2026-12-01T10:00:00.000Z',
  kind: 'flaky',
  sha: '0123456789abcdef',
  branch,
  job: 'ci/test/Linux',
  url: 'https://github.example/o/r/actions/runs/7',
});
/** A state where `a` is quarantined, `w` only watched. */
const quarantinedA = (): State => ({
  version: 1,
  tests: { a: { events: [flake()] }, w: { events: [{ ...flake('feature'), kind: 'failed' }] } },
});
const keeper = (github = fakeGitHub(), settings = config) => {
  const warnings: string[] = [];
  return { github, warnings, issues: issueKeeper(github, settings, (text) => warnings.push(text)) };
};

it('opens one issue for a test once it is quarantined, with the evidence, and keeps it across a retried save', async () => {
  const { github, issues, warnings } = keeper();
  const first = await issues.open(quarantinedA());
  expect(first.tests.a?.issue).toEqual({ number: 1, url: 'https://github.example/o/r/issues/1' });
  expect(first.tests.w?.issue).toBeUndefined();
  expect(github.issues[0]?.title).toBe('Flaky test: a');
  expect(github.issues[0]?.body).toContain('| 2026-12-01 10:00 | flaky | ` main ` | ` 0123456 ` | [run](https://github.example/o/r/actions/runs/7) |');
  expect(github.issues[0]?.body).toContain('after 14 days with no flake');

  // The save was refused: the change is made again on a newer state that has no issue yet.
  const again = await issues.open(quarantinedA());
  expect(again.tests.a?.issue?.number).toBe(1);
  expect(github.issues).toHaveLength(1);
  expect(warnings).toEqual([]);
});

it('adopts an open issue of the same title that another job opened', async () => {
  const github = fakeGitHub();
  await github.createIssue(issueTitle('a'), 'from another job');
  const { issues } = keeper(github);
  expect((await issues.open(quarantinedA())).tests.a?.issue?.number).toBe(1);
  expect(github.issues).toHaveLength(1);
});

it('closes its own issue as a duplicate when another job saved one first', async () => {
  const { github, issues } = keeper();
  await issues.open(quarantinedA()); // opens #1, and the save is refused
  const theirs = await github.createIssue('Flaky test: a (theirs)', '');
  const newer = quarantinedA();
  newer.tests.a!.issue = theirs;
  expect((await issues.open(newer)).tests.a?.issue?.number).toBe(2);
  expect(github.issues[0]).toMatchObject({ open: false, comments: ['Duplicate of #2.'] });
});

it('does not open an issue for a test quarantined by "always" alone, or with auto-quarantine off', async () => {
  const always = keeper(fakeGitHub(), { ...config, always: ['w'] });
  expect((await always.issues.open(quarantinedA())).tests.w?.issue).toBeUndefined();
  const off = keeper(fakeGitHub(), { ...config, autoQuarantine: false });
  expect((await off.issues.open(quarantinedA())).tests.a?.issue).toBeUndefined();
  expect(off.github.issues).toEqual([]);
});

it('releases a test whose issue a person closed, and does not close it again', async () => {
  const { github, issues } = keeper();
  const before = await issues.open(quarantinedA());
  github.issues[0]!.open = false;
  const after = await issues.release(before);
  expect(after.tests.a).toBeUndefined();
  expect(after.tests.w).toBeDefined();
  await issues.close(before, after);
  expect(github.issues[0]?.comments).toEqual([]);
});

it('closes the issue of a test that aged out, saying so', async () => {
  const { github, issues } = keeper();
  const before = await issues.open(quarantinedA());
  await issues.close(before, { version: 1, tests: { w: before.tests.w! } });
  expect(github.issues[0]).toMatchObject({ open: false, comments: ['No flake in 14 days: flaky-quarantine has released this test from quarantine.'] });
});

it('warns and carries on when GitHub fails, and keeps the quarantine', async () => {
  const { github, issues, warnings } = keeper();
  const withIssue = await issues.open(quarantinedA());
  github.down = true;
  const fresh = keeper(github);
  expect(await fresh.issues.release(withIssue)).toEqual(withIssue);
  expect(await fresh.issues.open(quarantinedA())).toEqual(quarantinedA());
  await fresh.issues.close(withIssue, { version: 1, tests: {} });
  expect(fresh.warnings).toEqual([
    'could not read issue #1 (503 Service Unavailable)',
    'no issue for a (503 Service Unavailable)',
    'could not close issue #1 (503 Service Unavailable)',
  ]);
  expect(warnings).toEqual([]);
});

it('needs a repository and a token for the API', () => {
  expect(() => gitHub({})).toThrow('issues need GITHUB_REPOSITORY and GITHUB_TOKEN or GH_TOKEN');
  expect(() => gitHub({ GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 't' })).not.toThrow();
});

it('calls the REST API with the token, and says what failed', async () => {
  const calls: Array<{ url: string; method: string; auth: string; body?: unknown }> = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({
      url,
      method: init.method!,
      auth: (init.headers as Record<string, string>).authorization!,
      ...(init.body ? { body: JSON.parse(init.body as string) } : {}),
    });
    if (url.endsWith('/issues/9')) return new Response('{}', { status: 404, statusText: 'Not Found' });
    if (init.method === 'GET' && url.includes('labels=')) {
      return Response.json([{ number: 3, html_url: 'h3', title: 'Flaky test: a' }, { number: 4, html_url: 'h4', title: 'pr', pull_request: {} }]);
    }
    return Response.json({ number: 5, html_url: 'h5', state: 'closed' });
  }) as typeof fetch;
  const api = gitHub({ GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'secret', GITHUB_API_URL: 'https://ghe.example/api/v3' }, fakeFetch);

  expect(await api.openIssues()).toEqual([{ number: 3, url: 'h3', title: 'Flaky test: a' }]);
  expect(await api.createIssue('t', 'b')).toEqual({ number: 5, url: 'h5' });
  expect(await api.isClosed(5)).toBe(true);
  await api.closeIssue(5, 'bye');
  await expect(api.isClosed(9)).rejects.toThrow('GitHub GET /issues/9: 404 Not Found');

  expect(calls.map((call) => `${call.method} ${call.url}`)).toEqual([
    `GET https://ghe.example/api/v3/repos/o/r/issues?state=open&labels=${LABEL}&per_page=100`,
    'POST https://ghe.example/api/v3/repos/o/r/issues',
    'GET https://ghe.example/api/v3/repos/o/r/issues/5',
    'POST https://ghe.example/api/v3/repos/o/r/issues/5/comments',
    'PATCH https://ghe.example/api/v3/repos/o/r/issues/5',
    'GET https://ghe.example/api/v3/repos/o/r/issues/9',
  ]);
  expect(calls.every((call) => call.auth === 'Bearer secret')).toBe(true);
  expect(calls[1]?.body).toEqual({ title: 't', body: 'b', labels: [LABEL] });
  expect(calls[4]?.body).toEqual({ state: 'closed' });
});
