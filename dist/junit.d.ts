import { type Outcome } from './results.js';
/**
 * Each test case of a JUnit report and how it ended. A test is named by its `classname` (its suite's name where it has
 * none) and its `name`. `flaky` is a test that failed and then passed on a retry within the run.
 *
 * Two test cases of one id come back twice, for the caller to keep the worse: two tests that cannot be told apart
 * are not taken for one flaky test, which would hide the one that fails. With `duplicatesAreRetries`, test cases of
 * one id in one `testsuite` element are instead attempts of one test, in the order written, and come back as one
 * result: that is how gotestsum's `--rerun-fails` and Gradle's test-retry plugin (without `mergeReruns`) write a
 * retried test. No report says which of the two a duplicate is, so it is the project's to say (config
 * `duplicatesAreRetries`), and safe only where a suite cannot hold two tests of one name, as a Go package cannot.
 * The same id in two suites (two Playwright projects, two Mocha files) is two tests either way.
 */
export declare function parseJUnit(xml: string, duplicatesAreRetries?: boolean): Array<[id: string, outcome: Outcome]>;
