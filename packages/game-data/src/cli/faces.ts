/**
 * Refait les visages à partir des illustrations déjà copiées dans le site, sans réseau ni nouvel import :
 * pnpm data:faces
 */
import fs from 'node:fs';
import { cutFaces } from '../faces';
import type { GameData } from '../types';

const target = new URL('../../data/current.json', import.meta.url);
const publicDir = new URL('../../../../apps/web/public', import.meta.url).pathname;
const data = JSON.parse(fs.readFileSync(target, 'utf8')) as GameData;
const done = await cutFaces(data, publicDir);
fs.writeFileSync(target, JSON.stringify(done, null, 1) + '\n');
console.log(`Visages : ${done.champions.length * 2} images dans public/game/${data.meta.patch}/{strip,hex}/.`);
