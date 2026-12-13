// A project of three tests for ../../vitest.test.ts: Vitest retries each failed test, and writes its own JUnit report
// beside flaky-quarantine's.
import { defineConfig } from 'vitest/config';
import FlakyQuarantineReporter from '../../../src/vitest.js';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['*.fixture.ts'],
    retry: 2,
    reporters: [
      new FlakyQuarantineReporter({ outputFile: `${process.env.FLAKY_OUT}/flaky-quarantine.json` }),
      ['junit', { outputFile: `${process.env.FLAKY_OUT}/junit.xml` }],
    ],
  },
});
