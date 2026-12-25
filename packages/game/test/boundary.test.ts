import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const root = new URL('../src/', import.meta.url),
  files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')),
  importing = (what: RegExp) => files.filter((f) => what.test(readFileSync(new URL(f, root), 'utf8')));

test('only the local host reaches past the line between screen and rules', () => {
  expect(importing(/@kcb\/rules\/host/)).toEqual(['local-host.ts']);
  expect(importing(/local-host/)).toEqual(['connection.ts']);
  // Nothing goes round the package's front door either
  expect(importing(/from '[^']*(packages\/)?rules\/src/)).toEqual([]);
});
