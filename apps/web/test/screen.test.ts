import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { WIDE } from '@/lib/screen';

it('le code et la charte changent de mise en page à la même largeur', () => {
  const tokens = JSON.parse(readFileSync(resolve(__dirname, '../../../docs/tokens.json'), 'utf8'));
  expect(`${WIDE}px`).toBe(tokens.breakpoint);
});
