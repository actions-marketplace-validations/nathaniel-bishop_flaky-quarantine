import { existsSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const marker = `${process.env.FLAKY_OUT}/tried`;

describe('sample', () => {
  it('passes', () => {});

  it('fails on its first try', () => {
    if (existsSync(marker)) return;
    writeFileSync(marker, '');
    throw new Error('first try');
  });

  it('fails every try', () => {
    expect(1).toBe(2);
  });

  it.skip('is skipped', () => {});
});
