import sharp from 'sharp';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { fakeMatches, FAKE_PLAYERS } from '@spatgg/players/fake';
import tokens from '@spatgg/tokens/tokens.json';
import { compCard } from '@/lib/cards/comp';
import { CARD } from '@/lib/cards/format';
import { packTiles, patchCard, PATCH_FLOOR } from '@/lib/cards/patch';
import { playerCard, PLACES_TOP } from '@/lib/cards/player';
import { fitSize, FLOOR, MARGIN, paintStage, TEXT_END } from '@/lib/cards/stage';
import { patches } from '@/lib/changes';
import { compSheet } from '@/lib/comp-sheet';
import { compById } from '@/lib/comps';
import { patchFaces, patchView } from '@/lib/patch-view';
import { profileView } from '@/lib/players/profile';
import { artView } from '@/lib/views';
import en from '../messages/en.json';
import fr from '../messages/fr.json';

type Box = { left: number; top: number; width: number; height: number };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const pixels = (image: Buffer, box: Box) => sharp(image).removeAlpha().extract(box).raw().toBuffer();
/** Le plus grand écart au gris de la page, dans un rectangle. */
async function stain(image: Buffer, box: Box): Promise<number> {
  const base = rgb(tokens['surface-base']);
  const data = await pixels(image, box);
  return data.reduce((worst, value, i) => Math.max(worst, Math.abs(value - base[i % 3])), 0);
}
const format = async (image: Buffer) => {
  const { width, height, format: type } = await sharp(image).metadata();
  return { width, height, format: type };
};
/** Ce qu'un texte ou un dessin a changé au visage : les pixels qui ne sont plus ceux de la scène. */
async function changed(card: Buffer, stage: Buffer, floor: number): Promise<number> {
  const box = { left: TEXT_END, top: 0, width: CARD.width - TEXT_END, height: Math.floor(floor) };
  const [a, b] = await Promise.all([pixels(card, box), pixels(stage, box)]);
  // L'image finale est un JPEG : il déplace un peu chaque pixel, jamais de 48.
  return a.reduce((count, value, i) => count + Number(Math.abs(value - b[i]) > 48), 0);
}
/** De l'encre claire dans la colonne de gauche, sur ces hauteurs. */
const inked = async (image: Buffer, top: number, height: number) =>
  (await sharp(image).extract({ left: MARGIN, top, width: TEXT_END - MARGIN, height }).stats()).channels[1].max > 225;
/** `CARD_OUT=/chemin/base` : garde les images pour les regarder. */
const keep = async (image: Buffer, name: string) => {
  if (process.env.CARD_OUT) await sharp(image).toFile(`${process.env.CARD_OUT}-${name}.jpg`);
  return image;
};
const speak = <T>(locale: 'fr' | 'en') => createTranslator({ locale, messages: { fr, en }[locale] }) as unknown as T;

/** Un profil inventé, sous le nom qu'on veut. */
function profile(name: string, tag: string, locale = 'fr') {
  const known = FAKE_PLAYERS[0][0];
  const played = fakeMatches(30).flatMap((m) => {
    const i = m.players.findIndex((p) => p.name === known);
    if (i < 0) return [];
    const { level, round, gold, seconds, units, traits } = m.players[i];
    return [{ id: m.id, at: m.at, seconds: m.seconds, set: m.set, place: i + 1, board: { level, round, gold, seconds, units, traits } }];
  });
  const rank = { at: played[0].at, tier: 'DIAMOND', division: 'IV', lp: 38, wins: 94, losses: 73 };
  return profileView({ player: { name, tag, platform: 'EUW1', refreshedAt: null }, total: played.length, ranks: [rank], matches: played }, locale);
}

describe('la scène', () => {
  it('garde le texte sur un gris uni, et le visage à droite', async () => {
    for (const id of ['DA_Jax19', 'DA_Taliyah19', 'DA_19_Ahri']) {
      const stage = await paintStage({ art: artView(id) });
      expect(await stain(stage, { left: 0, top: 0, width: TEXT_END, height: CARD.height }), id).toBeLessThanOrEqual(2);
      expect(await stain(stage, { left: 0, top: FLOOR, width: CARD.width, height: CARD.height - FLOOR }), id).toBeLessThanOrEqual(2);
      const { channels } = await sharp(stage).extract({ left: 850, top: 60, width: 300, height: 200 }).stats();
      expect(Math.max(...channels.map((c) => c.stdev)), id).toBeGreaterThan(25);
    }
  }, 30_000);

  it('écrit un nom aussi grand que la place le permet', () => {
    expect(fitSize('Jax', 80, 584)).toBe(80);
    const long = fitSize('Papier Carbone 16', 80, 584);
    expect(long).toBeLessThan(80);
    expect(long).toBeGreaterThan(50);
    // Un W prend trois fois la largeur d'un i ; une lettre coréenne ou chinoise, plus d'une fois et demie une lettre latine.
    expect(fitSize('WWWWWWWWWWWWWWWW', 80, 584)).toBeLessThan(40);
    expect(fitSize('한국어이름한국어', 80, 584)).toBeLessThan(fitSize('Abcdefgh', 80, 584));
  });
});

describe('l’image d’une compo', () => {
  it('son nom, ses chiffres et son plateau, sans rien sur le visage', async () => {
    for (const [id, locale] of [['jax-bodyguard', 'fr'], ['taliyah-beach-pop', 'fr'], ['shyvana-frontman', 'en']] as const) {
      const comp = compById.get(id)!;
      const image = await keep(await compCard(comp, locale, speak(locale)), id);
      expect(await format(image)).toEqual({ ...CARD, format: 'jpeg' });
      expect(await inked(image, 110, 200), `${id} : le nom`).toBe(true);
      expect(await inked(image, 330, 110), `${id} : les chiffres`).toBe(true);
      expect(await changed(image, await paintStage({ art: compSheet(comp, locale).arts[0] }), FLOOR), `${id} : le visage`).toBe(0);
      // Les portraits remplissent le bas de l'image : ce n'est pas un aplat.
      const { channels } = await sharp(image).extract({ left: MARGIN, top: 480, width: 700, height: 90 }).stats();
      expect(channels[0].stdev).toBeGreaterThan(30);
    }
  }, 30_000);
});

describe('la carte d’un joueur', () => {
  it('ses vingt dernières places, la plus récente à gauche, dans leurs couleurs', async () => {
    const view = profile(...FAKE_PLAYERS[0]);
    const image = await keep(await playerCard(view, 'fr', speak('fr')), 'joueur');
    expect(await format(image)).toEqual({ ...CARD, format: 'jpeg' });
    const tones = { first: rgb(tokens.best), top: rgb(tokens['tier-a']), low: rgb(tokens['place-low']) };
    const near = (r: number, g: number, b: number) =>
      Object.entries(tones).find(([, tone]) => Math.abs(tone[0] - r) + Math.abs(tone[1] - g) + Math.abs(tone[2] - b) < 60)?.[0] ?? null;
    // Une ligne de pixels en haut des cases, au-dessus des chiffres.
    const row = await pixels(image, { left: 0, top: PLACES_TOP + 6, width: CARD.width, height: 1 });
    const runs: { tone: string | null; length: number }[] = [];
    for (let x = 0; x < CARD.width; x++) {
      const tone = near(row[3 * x], row[3 * x + 1], row[3 * x + 2]);
      if (runs.at(-1)?.tone === tone) runs.at(-1)!.length++;
      else runs.push({ tone, length: 1 });
    }
    // Le bord d'une case passe par des tons intermédiaires, sur un ou deux pixels.
    expect(runs.filter(({ tone, length }) => tone && length > 12).map(({ tone }) => tone)).toEqual(view.games.slice(0, 20).map(({ place }) => (place === 1 ? 'first' : place <= 4 ? 'top' : 'low')));
  }, 30_000);

  it('porte ses badges, sous son nom', async () => {
    const view = profile(...FAKE_PLAYERS[0]);
    expect(view.badges.length).toBeGreaterThan(0);
    const chip = rgb(tokens['surface-raised']);
    const chips = async (image: Buffer) => {
      const data = await pixels(image, { left: MARGIN, top: 240, width: TEXT_END - MARGIN, height: 100 });
      let count = 0;
      for (let i = 0; i < data.length; i += 3) count += Number(chip.every((value, k) => Math.abs(value - data[i + k]) <= 4));
      return count;
    };
    const [on, off] = await Promise.all([view, { ...view, badges: [] }].map((v) => playerCard(v, 'fr', speak('fr')).then(chips)));
    expect(off).toBeLessThan(500);
    expect(on).toBeGreaterThan(3000);
  }, 30_000);

  it('un pseudo impossible tient à gauche du visage', async () => {
    const names = [['WWWWWWWWWWWWWWWW', 'WWWWW'], ['한국어이름한국어이름한국어이름한', 'KR1'], ['Øresund Ångström', '12345']];
    const image = await Promise.all(names.map(([name, tag]) => playerCard(profile(name, tag), 'fr', speak('fr'))));
    const stage = await paintStage({ art: artView(profile('a', 'b').faces[0]) });
    for (const [i, card] of image.entries()) {
      await keep(card, `joueur-${i}`);
      expect(await inked(card, 110, 200), names[i][0]).toBe(true);
      expect(await changed(card, stage, FLOOR), names[i][0]).toBe(0);
    }
  }, 60_000);
});

describe('le récapitulatif d’un patch', () => {
  it('range renforcés et affaiblis côte à côte, sans que deux vignettes se touchent', () => {
    const { wall } = patchView(patches.current, 'fr');
    const box = { x: 56, y: 400, width: 1088, height: 200 };
    const some = (n: number) => Array.from({ length: n }, (_, i) => ({ ...wall.up[0], id: `v${i}` }));
    for (const { up, down } of [wall, { up: some(70), down: some(3) }, { up: some(1), down: some(0) }, { up: some(0), down: some(9) }, { up: some(5), down: some(60) }]) {
      const { tiles, side, titles } = packTiles({ up, down }, box);
      expect(tiles).toHaveLength(up.length + down.length);
      expect(titles.map((title) => title.way)).toEqual([...(up.length ? ['up'] : []), ...(down.length ? ['down'] : [])]);
      for (const { x, y } of tiles) {
        expect(x).toBeGreaterThanOrEqual(box.x - 0.01);
        expect(x + side).toBeLessThanOrEqual(box.x + box.width + 0.01);
        expect(y).toBeGreaterThanOrEqual(box.y - 0.01);
        expect(y + side).toBeLessThanOrEqual(box.y + box.height + 0.01);
      }
      for (const [i, a] of tiles.entries())
        for (const b of tiles.slice(i + 1)) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThan(side);
      // Tous les renforcés à gauche de tous les affaiblis.
      const right = Math.max(0, ...tiles.filter((x) => x.way === 'up').map((x) => x.x + side));
      expect(Math.min(CARD.width, ...tiles.filter((x) => x.way === 'down').map((x) => x.x))).toBeGreaterThan(right);
    }
  });

  it('dit le patch, ce qui a changé, et laisse le visage nu', async () => {
    for (const locale of ['fr', 'en'] as const) {
      const image = await keep(await patchCard(patches.current, locale, speak(locale)), `patch-${locale}`);
      expect(await format(image)).toEqual({ ...CARD, format: 'jpeg' });
      expect(await inked(image, 100, 90)).toBe(true);
      expect(await changed(image, await paintStage({ art: artView(patchFaces(patches.current)[0]), floor: PATCH_FLOOR }), PATCH_FLOOR)).toBe(0);
      const { channels } = await sharp(image).extract({ left: MARGIN, top: 420, width: 1088, height: 170 }).stats();
      expect(channels[1].stdev).toBeGreaterThan(30);
    }
  }, 30_000);
});
