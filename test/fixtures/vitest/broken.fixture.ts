// A file that cannot be loaded: a failure of no one test.
import { it } from 'vitest';

throw new Error('this file cannot be loaded');

it('never runs', () => {});
