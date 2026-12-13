import { defineConfig } from '@playwright/test';

export default defineConfig({
  // Optional. With retries a flaky test is found in the run it flakes in; without, when a failed job is rerun.
  retries: process.env.CI ? 2 : 0,
  // includeRetries: without it, the JUnit report does not show that a test failed before it passed on a retry.
  reporter: [['list'], ['junit', { outputFile: 'reports/junit.xml', includeRetries: true }]],
});
