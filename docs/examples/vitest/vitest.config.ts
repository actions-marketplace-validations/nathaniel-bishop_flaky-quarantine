import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Optional. With retries a flaky test is found in the run it flakes in; without, when a failed job is rerun.
    retry: 2,
    // Vitest's own JUnit reporter writes a test that passed on a retry as a plain pass: use flaky-quarantine's reporter.
    // It comes with the package: npm install --save-dev flaky-quarantine
    reporters: ['default', ['flaky-quarantine/vitest', { outputFile: 'reports/flaky-quarantine.json' }]],
  },
});
