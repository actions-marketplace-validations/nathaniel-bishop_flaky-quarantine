// What each common runner's JUnit report comes to: the ids and outcomes below are the specification of test identity
// per runner. Every report is a real one; test/fixtures/reports/README.md says how each was made. Each sample project
// has the same tests: one that passes, one that fails, one skipped, one that fails once and then passes on a retry,
// nested suites, a parameterized test, and a test of the same name in a second file or class.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseJUnit } from '../src/junit.js';
import type { Outcome } from '../src/results.js';

const parse = (file: string, duplicatesAreRetries = false): Array<[string, Outcome]> =>
  parseJUnit(readFileSync(join(import.meta.dirname, 'fixtures', 'reports', file), 'utf8'), duplicatesAreRetries);

describe('JavaScript', () => {
  it('Vitest: the file from the root, then the describe blocks; a retried test is a plain pass', () => {
    expect(parse('vitest.xml')).toEqual([
      ['cart.test.js > cart > passes', 'passed'],
      ['cart.test.js > cart > fails', 'failed'],
      ['cart.test.js > cart > is skipped', 'skipped'],
      ['cart.test.js > cart > is todo', 'skipped'],
      ['cart.test.js > cart > fails once then passes', 'passed'],
      ['cart.test.js > cart > nested > handles 1', 'passed'],
      ['cart.test.js > cart > nested > handles 2', 'passed'],
      ['cart.test.js > cart > throws an error', 'failed'],
      ['cart.test.js > top level', 'passed'],
      ['sub/cart.test.js > cart > passes', 'passed'],
    ]);
  });

  it('Jest (jest-junit, configured): the same ids as Vitest, from a Windows run; a retried test is a plain pass', () => {
    expect(parse('jest.xml')).toEqual([
      ['jest/sub/cart.test.js > cart > passes', 'passed'],
      ['jest/cart.test.js > cart > passes', 'passed'],
      ['jest/cart.test.js > cart > fails', 'failed'],
      ['jest/cart.test.js > cart > is skipped', 'skipped'],
      ['jest/cart.test.js > cart > fails once then passes', 'passed'],
      ['jest/cart.test.js > cart > nested > handles 1', 'passed'],
      ['jest/cart.test.js > cart > nested > handles 2', 'passed'],
      ['jest/cart.test.js > cart > throws an error', 'failed'],
      // jest-junit writes `test.todo` with no `skipped` element.
      ['jest/cart.test.js > cart > is todo', 'passed'],
      ['jest/cart.test.js > top level', 'passed'],
    ]);
  });

  it('Jest (jest-junit, defaults): the title twice, no file, so tests of one name in two files are one id', () => {
    expect(parse('jest-default.xml')).toEqual([
      ['cart passes > cart passes', 'passed'],
      ['cart passes > cart passes', 'passed'],
      ['cart fails > cart fails', 'failed'],
      ['cart is skipped > cart is skipped', 'skipped'],
      ['cart fails once then passes > cart fails once then passes', 'passed'],
      ['cart nested handles 1 > cart nested handles 1', 'passed'],
      ['cart nested handles 2 > cart nested handles 2', 'passed'],
      ['cart throws an error > cart throws an error', 'failed'],
      ['cart is todo > cart is todo', 'passed'],
      [' top level >  top level', 'passed'],
    ]);
  });

  it('Mocha (mocha-junit-reporter, jenkinsMode): the describe blocks, then the title; no file', () => {
    expect(parse('mocha.xml')).toEqual([
      ['top level', 'passed'],
      ['cart > passes', 'passed'],
      ['cart > fails', 'failed'],
      ['cart > is skipped', 'skipped'],
      ['cart > is pending', 'skipped'],
      ['cart > fails once then passes', 'passed'],
      ['cart > throws an error', 'failed'],
      ['cart.nested > handles 1', 'passed'],
      ['cart.nested > handles 2', 'passed'],
      // mocha/sub/cart.spec.js: another file, the same id.
      ['cart > passes', 'passed'],
    ]);
  });

  it('Mocha (mocha-junit-reporter, defaults): the title, then the full title; skipped tests left out', () => {
    expect(parse('mocha-default.xml')).toEqual([
      ['top level > top level', 'passed'],
      ['passes > cart passes', 'passed'],
      ['fails > cart fails', 'failed'],
      ['fails once then passes > cart fails once then passes', 'passed'],
      ['throws an error > cart throws an error', 'failed'],
      ['handles 1 > cart nested handles 1', 'passed'],
      ['handles 2 > cart nested handles 2', 'passed'],
      ['passes > cart passes', 'passed'],
    ]);
  });

  it('Playwright (includeRetries, includeProjectInTestName): the file, then the project and titles', () => {
    const tests = (project: string): Array<[string, Outcome]> => [
      [`cart.spec.js > [${project}] cart › passes`, 'passed'],
      [`cart.spec.js > [${project}] cart › fails`, 'failed'],
      [`cart.spec.js > [${project}] cart › is skipped`, 'skipped'],
      [`cart.spec.js > [${project}] cart › fails once then passes`, 'flaky'],
      [`cart.spec.js > [${project}] cart › nested › handles 1`, 'passed'],
      [`cart.spec.js > [${project}] cart › nested › handles 2`, 'passed'],
      [`cart.spec.js > [${project}] cart › throws an error`, 'failed'],
      [`cart.spec.js > [${project}] cart › fixme`, 'skipped'],
      [`cart.spec.js > [${project}] top level`, 'passed'],
      [`sub/cart.spec.js > [${project}] cart › passes`, 'passed'],
    ];
    expect(parse('playwright.xml')).toEqual([...tests('chromium'), ...tests('firefox')]);
  });

  it('Playwright (includeRetries only): two projects give the same ids, one suite each, so both come back', () => {
    const tests: Array<[string, Outcome]> = [
      ['cart.spec.js > cart › passes', 'passed'],
      ['cart.spec.js > cart › fails', 'failed'],
      ['cart.spec.js > cart › is skipped', 'skipped'],
      ['cart.spec.js > cart › fails once then passes', 'flaky'],
      ['cart.spec.js > cart › nested › handles 1', 'passed'],
      ['cart.spec.js > cart › nested › handles 2', 'passed'],
      ['cart.spec.js > cart › throws an error', 'failed'],
      ['cart.spec.js > cart › fixme', 'skipped'],
      ['cart.spec.js > top level', 'passed'],
      ['sub/cart.spec.js > cart › passes', 'passed'],
    ];
    expect(parse('playwright-default.xml')).toEqual([...tests, ...tests]);
  });
});

describe('Python', () => {
  const tests = (retried: Outcome): Array<[string, Outcome]> => [
    ['tests.sub.test_cart > test_passes', 'passed'],
    ['tests.test_cart > test_passes', 'passed'],
    ['tests.test_cart > test_fails', 'failed'],
    ['tests.test_cart > test_is_skipped', 'skipped'],
    ['tests.test_cart > test_fails_once_then_passes', retried],
    ['tests.test_cart > test_handles[1]', 'passed'],
    ['tests.test_cart > test_handles[2]', 'passed'],
    ['tests.test_cart > test_handles[a/b]', 'passed'],
    // An exception in a fixture is an `error`.
    ['tests.test_cart > test_errors_in_setup', 'failed'],
    // xfail is `skipped`; xpass a pass, unless strict.
    ['tests.test_cart > test_xfail', 'skipped'],
    ['tests.test_cart > test_xpass', 'passed'],
    ['tests.test_cart > test_xpass_strict', 'failed'],
    ['tests.test_cart.TestCart > test_adds', 'passed'],
    ['tests.test_cart.TestCart.TestNested > test_removes', 'passed'],
  ];

  it('pytest: the module, then any classes, dotted; then the function and its parameters', () => {
    expect(parse('pytest.xml')).toEqual(tests('failed'));
  });

  it('pytest-rerunfailures: an attempt before the last is written as a pass, so a retried test is a plain pass', () => {
    // A test that failed every attempt is written pass, pass, failure: read in order, it stays failed.
    // (Read with duplicatesAreRetries so each test comes back once; without it the worse of its attempts is the same.)
    expect(parse('pytest-rerunfailures.xml', true)).toEqual(tests('passed'));
  });
});

describe('Go', () => {
  it('gotestsum: the package, then the test and its subtests by `/`', () => {
    expect(parse('gotestsum.xml')).toEqual([
      ['example.com/shop/cart > TestFails', 'failed'],
      ['example.com/shop/cart > TestFailsOnceThenPasses', 'failed'],
      ['example.com/shop/cart > TestCart/fails_inside', 'failed'],
      // A parent test fails with its subtest.
      ['example.com/shop/cart > TestCart', 'failed'],
      ['example.com/shop/cart > TestPanics', 'failed'],
      ['example.com/shop/cart > TestIsSkipped', 'skipped'],
      ['example.com/shop/cart > TestPasses', 'passed'],
      ['example.com/shop/cart > TestCart/nested/one', 'passed'],
      ['example.com/shop/cart > TestCart/nested/two_words', 'passed'],
      ['example.com/shop/cart > TestCart/nested/a/b', 'passed'],
      ['example.com/shop/cart > TestCart/nested', 'passed'],
      ['example.com/shop/cart/sub > TestPasses', 'passed'],
    ]);
  });

  it('gotestsum --rerun-fails, with duplicatesAreRetries: each attempt is a test case; a pass after failures is flaky', () => {
    expect(parse('gotestsum-rerun-fails.xml', true)).toEqual([
      ['example.com/shop/cart > TestFails', 'failed'],
      ['example.com/shop/cart > TestFailsOnceThenPasses', 'flaky'],
      ['example.com/shop/cart > TestCart/fails_inside', 'failed'],
      ['example.com/shop/cart > TestCart', 'failed'],
      ['example.com/shop/cart > TestIsSkipped', 'skipped'],
      ['example.com/shop/cart > TestPasses', 'passed'],
      ['example.com/shop/cart > TestCart/nested/one', 'passed'],
      ['example.com/shop/cart > TestCart/nested/two_words', 'passed'],
      ['example.com/shop/cart > TestCart/nested/a/b', 'passed'],
      ['example.com/shop/cart > TestCart/nested', 'passed'],
      ['example.com/shop/cart/sub > TestPasses', 'passed'],
    ]);
  });

  it('go-junit-report: the same ids as gotestsum', () => {
    expect(parse('go-junit-report.xml')).toEqual([
      ['example.com/shop/cart > TestPasses', 'passed'],
      ['example.com/shop/cart > TestFails', 'failed'],
      ['example.com/shop/cart > TestIsSkipped', 'skipped'],
      ['example.com/shop/cart > TestFailsOnceThenPasses', 'failed'],
      ['example.com/shop/cart > TestCart', 'failed'],
      ['example.com/shop/cart > TestCart/nested', 'passed'],
      ['example.com/shop/cart > TestCart/nested/one', 'passed'],
      ['example.com/shop/cart > TestCart/nested/two_words', 'passed'],
      ['example.com/shop/cart > TestCart/nested/a/b', 'passed'],
      ['example.com/shop/cart > TestCart/fails_inside', 'failed'],
      ['example.com/shop/cart > TestPanics', 'failed'],
      ['example.com/shop/cart/sub > TestPasses', 'passed'],
    ]);
  });
});

describe('JVM', () => {
  it('Maven Surefire (rerunFailingTestsCount): the class, then the method; a retried test has flakyFailure', () => {
    expect(parse('surefire.xml')).toEqual([
      ['shop.CartTest > failsOnceThenPasses', 'flaky'],
      ['shop.CartTest > passes', 'passed'],
      // failure, then a rerunFailure for each retry.
      ['shop.CartTest > fails', 'failed'],
      // The method, not its @DisplayName.
      ['shop.CartTest > named', 'passed'],
      ['shop.CartTest > handles(int)[1]', 'passed'],
      ['shop.CartTest > handles(int)[2]', 'passed'],
      ['shop.CartTest > throwsAnError', 'failed'],
      ['shop.CartTest > isSkipped', 'skipped'],
      ['shop.CartTest > handlesToo(int)[1]', 'passed'],
      ['shop.CartTest$Nested1 > removes', 'passed'],
    ]);
  });

  const gradle: Array<[string, Outcome]> = [
    ['shop.CartTest > failsOnceThenPasses()', 'flaky'],
    ['shop.CartTest > passes()', 'passed'],
    ['shop.CartTest > fails()', 'failed'],
    // The @DisplayName.
    ['shop.CartTest > has a display name', 'passed'],
    // JUnit 5's default name for a parameterized case leaves out the method: handles(1) and handlesToo(1) are one id.
    ['shop.CartTest > [1] 1', 'passed'],
    ['shop.CartTest > [2] 2', 'passed'],
    ['shop.CartTest > throwsAnError()', 'failed'],
    ['shop.CartTest > isSkipped()', 'skipped'],
  ];

  it('Gradle (test-retry, mergeReruns): the class, then the method or display name; flakyFailure as Surefire', () => {
    // handlesToo(1) comes back as a second `[1] 1`: the two cannot be told apart, so the worse of them stands.
    expect(parse('gradle.xml')).toEqual([...gradle, ['shop.CartTest > [1] 1', 'passed']]);
  });

  it('Gradle (test-retry, defaults), with duplicatesAreRetries: a pass after a failure is flaky', () => {
    expect(parse('gradle-test-retry.xml', true)).toEqual(gradle);
  });
});

describe('others', () => {
  it('RSpec (rspec_junit_formatter): the spec file, dotted, then the full description; a retried test is a plain pass', () => {
    expect(parse('rspec.xml')).toEqual([
      ['spec.cart_spec > cart passes', 'passed'],
      ['spec.cart_spec > cart fails', 'failed'],
      ['spec.cart_spec > cart is skipped', 'skipped'],
      ['spec.cart_spec > cart is pending with xit', 'skipped'],
      // `pending` that fails as expected.
      ['spec.cart_spec > cart is pending and fails', 'skipped'],
      ['spec.cart_spec > cart fails once then passes', 'passed'],
      ['spec.cart_spec > cart throws an error', 'failed'],
      ['spec.cart_spec > cart nested handles 1', 'passed'],
      ['spec.cart_spec > cart nested handles 2', 'passed'],
      ['spec.cart_spec > String is expected to be empty', 'passed'],
      ['spec.sub.cart_spec > cart passes', 'passed'],
    ]);
  });

  it('.NET (JunitXml.TestLogger, NUnit): the class, then the method and its arguments; a retried test is a plain pass', () => {
    expect(parse('dotnet.xml')).toEqual([
      ['Cart.Tests.CartTests > Fails', 'failed'],
      ['Cart.Tests.CartTests > FailsOnceThenPasses', 'passed'],
      ['Cart.Tests.CartTests > Handles(1)', 'passed'],
      ['Cart.Tests.CartTests > Handles(2)', 'passed'],
      ['Cart.Tests.CartTests > Handles("a.b")', 'passed'],
      ['Cart.Tests.CartTests > IsSkipped', 'skipped'],
      ['Cart.Tests.CartTests > Passes', 'passed'],
      ['Cart.Tests.CartTests > ThrowsAnError', 'failed'],
      ['Cart.Tests.CartTests+Nested > Removes', 'passed'],
      ['Cart.Tests.Sub.CartTests > Passes', 'passed'],
    ]);
  });
});
