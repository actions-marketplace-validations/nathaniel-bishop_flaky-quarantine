# Changelog

All notable changes are written here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-13

### Added

- `flaky-quarantine run`: runs a test command, reads its JUnit XML and flaky-quarantine JSON reports, and fails only on failures
  of tests that are not quarantined. Records failures and flakes in `state.json` (`version: 1`) on the `flaky-tests`
  branch.
- Flaky detection two ways: a pass on a retry within a run, and a pass and a failure of one test on the same commit
  in one job. A flake whose commit is later seen on a stable branch counts as that branch's.
- Quarantine of proven flaky tests, release after `days` without a flake, and `broken` for a quarantined test that
  fails every time on the stable branches.
- Observe mode (`"autoQuarantine": false`): find and list flaky tests, ignore nothing but `always`.
- `run --observations <file>` and `flaky-quarantine record <file...>`, so test jobs need only read access.
- `issues` config: one GitHub issue per newly quarantined test, closed when the test has been quiet for `days`;
  closing it by hand releases the test.
- `flaky-quarantine status [--json]`.
- `flaky-quarantine/vitest`: a Vitest reporter that keeps a pass on a retry as flaky, and writes a file that could not be
  loaded and a suite whose hook threw as failures.
- `duplicatesAreRetries` config: read repeated test cases of one id as tries of one test, for gotestsum
  `--rerun-fails`.
- Reports checked against real output of ten runners (`test/fixtures/reports/`).
- GitHub Actions: the run action (`action.yml`) and the record action (`record/action.yml`).
- `run --exit-code <n>`, and the run action's `test-outcome` input: for tests that ran in a step of their own, the
  same decision as for a wrapped command, so that a crash with no failed test in the reports stays a failure.
