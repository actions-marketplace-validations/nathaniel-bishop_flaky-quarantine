# Real JUnit reports

Each file was written by actually running the runner on a small sample project, on Windows 11 (December 2026). Every
sample has the same tests: one that passes, one that fails, one that throws, one skipped, one that fails on its first
try and passes on a retry (a marker file or a counter), nested suites, a parameterized test, and a test of the same
name in a second file or class. `test/runners.test.ts` asserts what each report comes to.

Edits made after the run, and nothing else: stack frame lines (`    at …`) were removed, keeping any markup on the same
line; the machine's hostname was replaced by `build-host`; the folder the samples ran in was replaced by `C:\work`; Surefire's `<property>` elements (the JVM's system
properties, which hold user and path details) were removed. Each file was checked against its original with Python's
XML parser: the same elements with the same attributes, in the same order.

| File | Tool versions | Command and configuration |
| --- | --- | --- |
| `vitest.xml` | Vitest 5.1.2, Node 24.11.1 | `vitest run --root vt` with `reporters: ['default', ['junit', { outputFile: '../reports/vitest.xml' }]]`; test `{ retry: 2 }` |
| `jest.xml` | Jest 30.5.2, jest-junit 17.0.0 | `jest --config jest/jest.config.js --rootDir jest`, run from the folder above `jest/`, with `['jest-junit', { suiteNameTemplate: '{filepath}', classNameTemplate: '{filepath}', titleTemplate: (vars) => [vars.classname, vars.title].filter(Boolean).join(' > '), ancestorSeparator: ' > ' }]`; `jest.retryTimes(2)` |
| `jest-default.xml` | as above | `jest --rootDir jest --reporters=default --reporters=jest-junit` (jest-junit's defaults) |
| `mocha.xml` | Mocha 11.8.0, mocha-junit-reporter 2.2.1 | `mocha --config .mocharc.json` with `"reporter-option": ["mochaFile=reports/mocha.xml", "jenkinsMode=true", "suiteTitleSeparatedBy=.", "includePending=true"]`; `this.retries(2)`. (mocha-junit-reporter 2.2.1 does not load under Mocha 12.) |
| `mocha-default.xml` | as above | `mocha 'mocha/**/*.spec.js' --reporter mocha-junit-reporter --reporter-options mochaFile=reports/mocha-default.xml` |
| `playwright.xml` | @playwright/test 1.65.1 | `playwright test` with `retries: 1`, projects `chromium` and `firefox` (tests use no browser), `reporter: [['junit', { outputFile: 'reports/playwright.xml', includeRetries: true, includeProjectInTestName: true }]]` |
| `playwright-default.xml` | as above | as above without `includeProjectInTestName` |
| `pytest.xml` | pytest 9.2.0, Python 3.12.10 | `pytest -q tests -p no:rerunfailures -p no:cacheprovider --junitxml=reports/pytest-plain.xml` (default `junit_family`, xunit2) |
| `pytest-rerunfailures.xml` | pytest 9.2.0, pytest-rerunfailures 16.7 | `pytest -q tests --reruns 1 -p no:cacheprovider --junitxml=reports/pytest-reruns.xml`; the flaky test also has `@pytest.mark.flaky(reruns=2)` |
| `gotestsum.xml` | Go 1.27.5, gotestsum 1.13.0 | `gotestsum --junitfile gotestsum.xml -- ./...` |
| `gotestsum-rerun-fails.xml` | as above | `gotestsum --junitfile gotestsum-rerun.xml --rerun-fails=2 --packages ./... -- -skip TestPanics` (gotestsum will not rerun after a panic) |
| `go-junit-report.xml` | Go 1.27.5, go-junit-report 2.1.0 | `go test -v ./... 2>&1 \| go-junit-report > go-junit-report.xml` |
| `surefire.xml` | Maven 3.9.16, maven-surefire-plugin 3.5.4, JUnit Jupiter 5.13.4, Temurin JDK 21.0.12 | `mvn test` with `<rerunFailingTestsCount>2</rerunFailingTestsCount>`; `target/surefire-reports/TEST-shop.CartTest.xml` |
| `gradle.xml` | Gradle 9.9.4, org.gradle.test-retry 1.6.4, JUnit Jupiter 5.13.4, Temurin JDK 21.0.12 | `gradle test` with `test { useJUnitPlatform(); ignoreFailures = true; retry { maxRetries = 2 }; reports.junitXml.mergeReruns = true }`; `build/test-results/test/TEST-shop.CartTest.xml` |
| `gradle-test-retry.xml` | as above | as above without `mergeReruns` |
| `rspec.xml` | Ruby 4.0.10 (RubyInstaller), rspec 3.13.2, rspec_junit_formatter 0.8.0, rspec-retry 0.6.2 | `rspec -I spec --format progress --format RspecJunitFormatter --out rspec.xml`; `retry: 3` on the flaky example |
| `dotnet.xml` | .NET SDK 10.0.403 (net8.0 target), NUnit 3.14.0, NUnit3TestAdapter 4.5.0, Microsoft.NET.Test.Sdk 17.8.0, JunitXml.TestLogger 8.1.0 | `dotnet test --logger "junit;LogFilePath=../reports/dotnet.xml"`; `[Retry(2)]` on the flaky test |
