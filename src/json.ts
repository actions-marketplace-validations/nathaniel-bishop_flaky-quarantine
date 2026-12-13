// JSON as flaky-quarantine writes it: one space of indent, so that a change to a file reads as a diff.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const toJson = (value: unknown): string => `${JSON.stringify(value, null, 1)}\n`;

/** Writes `value` to the file, and the folders it is in where they are missing. */
export function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, toJson(value));
}
