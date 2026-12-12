import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTokens, type TokensFile } from './build';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../../docs/tokens.json');
const outDir = resolve(here, '../dist');

const file = JSON.parse(readFileSync(source, 'utf8')) as TokensFile;
const { css, resolved } = buildTokens(file);

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'tokens.css'), css);
writeFileSync(resolve(outDir, 'tokens.json'), JSON.stringify(resolved, null, 2) + '\n');

console.log(`tokens : ${Object.keys(resolved).length} variables écrites dans packages/tokens/dist/`);
