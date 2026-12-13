// A suite whose hook throws: its tests are skipped, and the failure is the suite's.
import { beforeAll, describe, it } from 'vitest';

describe('with a hook that throws', () => {
  beforeAll(() => {
    throw new Error('the hook threw');
  });

  it('never runs', () => {});
});
