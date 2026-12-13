// GitHub's issues, in memory: what the tests give flaky-quarantine in place of the API.
import type { GitHub } from '../src/github.js';

export interface FakeIssue {
  number: number;
  url: string;
  title: string;
  body: string;
  open: boolean;
  comments: string[];
}

export interface FakeGitHub extends GitHub {
  issues: FakeIssue[];
  /** While true, every call fails as an API that is down does. */
  down: boolean;
}

export function fakeGitHub(): FakeGitHub {
  const issues: FakeIssue[] = [];
  const up = (): void => {
    if (fake.down) throw new Error('503 Service Unavailable');
  };
  const find = (number: number): FakeIssue => {
    const issue = issues.find((candidate) => candidate.number === number);
    if (issue === undefined) throw new Error('404 Not Found');
    return issue;
  };
  const fake: FakeGitHub = {
    issues,
    down: false,
    async openIssues() {
      up();
      return issues.filter((issue) => issue.open).map(({ number, url, title }) => ({ number, url, title }));
    },
    async createIssue(title, body) {
      up();
      const number = issues.length + 1;
      const url = `https://github.example/o/r/issues/${number}`;
      issues.push({ number, url, title, body, open: true, comments: [] });
      return { number, url };
    },
    async isClosed(number) {
      up();
      return !find(number).open;
    },
    async closeIssue(number, comment) {
      up();
      find(number).comments.push(comment);
      find(number).open = false;
    },
  };
  return fake;
}
