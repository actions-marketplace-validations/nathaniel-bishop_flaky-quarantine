import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// GitHub evaluates ${{ }} wherever it stands in an action's metadata, a description included, and refuses the whole
// action over one it cannot evaluate there (`steps`, say). Found by running the action; kept from coming back here.
it.each(['action.yml', 'record/action.yml'])('%s holds an expression only where GitHub evaluates one', (file) => {
  const [metadata = ''] = readFileSync(join(import.meta.dirname, '..', file), 'utf8').split(/^runs:/m);
  const stray = metadata
    .split('\n')
    .filter((line) => line.includes('${{') && !/^\s*(#|value:|default:)/.test(line));
  expect(stray).toEqual([]);
});
