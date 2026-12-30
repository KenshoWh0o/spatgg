import sharp from 'sharp';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { fakeMatches, FAKE_PLAYERS } from '@spatgg/players/fake';
import { CARD } from '@/lib/cards/format';
import { fitSize, litCells } from '@/lib/cards/stage';
import { compCard } from '@/lib/cards/comp';
import { layoutWall, patchCard } from '@/lib/cards/patch';
import { playerCard } from '@/lib/cards/player';
import { patches } from '@/lib/changes';
import { comps } from '@/lib/comps';
import { patchView } from '@/lib/patch-view';
import { profileView } from '@/lib/players/profile';
import messages from '../messages/fr.json';

describe('image à partager', () => {
  it('écrit un nom aussi grand que la place le permet', () => {
    expect(fitSize('Jax', 150, 700)).toBe(150);
    const long = fitSize('Papier Carbone 16', 150, 700);
    expect(long).toBeLessThan(150);
    expect(long).toBeGreaterThan(70);
    // Une lettre coréenne ou chinoise prend plus de deux fois la largeur d'une lettre latine resserrée.
    expect(fitSize('한국어이름한국어', 150, 700)).toBeLessThan(fitSize('Abcdefgh', 150, 700));
  });

  it('allume huit pastilles pour une victoire, une seule pour une 8e place', () => {
    expect([1, 2, 7, 8].map(litCells)).toEqual([8, 7, 2, 1]);
  });

  it('dessine la carte d’un joueur au format des aperçus de lien', async () => {
    const [name, tag] = FAKE_PLAYERS[0];
    const played = fakeMatches(30).flatMap((m) => {
      const i = m.players.findIndex((p) => p.name === name);
      if (i < 0) return [];
      const { level, round, gold, seconds, units, traits } = m.players[i];
      return [{ id: m.id, at: m.at, seconds: m.seconds, set: m.set, place: i + 1, board: { level, round, gold, seconds, units, traits } }];
    });
    const rank = { at: played[0].at, tier: 'DIAMOND', division: 'IV', lp: 38, wins: 94, losses: 73 };
    const view = profileView(
      { player: { name, tag, platform: 'EUW1', refreshedAt: null }, total: played.length, ranks: [rank], matches: played },
      'fr',
    );
    const t = createTranslator({ locale: 'fr', messages, namespace: 'player' });
    const image = await playerCard(view, 'fr', t as unknown as Parameters<typeof playerCard>[2]);
    if (process.env.CARD_OUT) await sharp(image).toFile(process.env.CARD_OUT);
    const { width, height, format } = await sharp(image).metadata();
    expect({ width, height, format }).toEqual({ ...CARD, format: 'jpeg' });
    // Le nom est écrit : de l'encre claire dans le bandeau de gauche, là où la scène est sombre.
    const { channels } = await sharp(image).extract({ left: 56, top: 130, width: 500, height: 130 }).stats();
    expect(channels[1].max).toBeGreaterThan(230);
  }, 30_000);

  it('dessine l’aperçu d’une compo avec son plateau', async () => {
    const t = createTranslator({ locale: 'fr', messages, namespace: 'comp' });
    const image = await compCard(comps[0], 'fr', t as unknown as Parameters<typeof compCard>[2]);
    if (process.env.CARD_OUT) await sharp(image).toFile(process.env.CARD_OUT.replace('.jpg', '-comp.jpg'));
    const { width, height, format } = await sharp(image).metadata();
    expect({ width, height, format }).toEqual({ ...CARD, format: 'jpeg' });
    // Les portraits remplissent le bas de l'image : ce n'est pas un aplat.
    const { channels } = await sharp(image).extract({ left: 56, top: 460, width: 700, height: 90 }).stats();
    expect(channels[0].stdev).toBeGreaterThan(30);
  }, 30_000);

  it('range le mur d’un patch sans que deux vignettes se touchent, quel que soit leur nombre', () => {
    const { wall } = patchView(patches.current, 'fr');
    const box = { x: 56, y: 230, width: 1088, height: 370 };
    const crowded = wall.map((column) => ({ ...column, up: [...column.up, ...column.up, ...column.up] }));
    for (const columns of [wall, crowded, wall.slice(0, 1)]) {
      const { tiles, side, line, label } = layoutWall(columns, box);
      expect(tiles).toHaveLength(columns.flatMap((c) => [...c.up, ...c.down]).length);
      for (const { x, y, way } of tiles) {
        expect(x).toBeGreaterThanOrEqual(box.x - 0.01);
        expect(x + side).toBeLessThanOrEqual(box.x + box.width + 0.01);
        // Renforcés au-dessus de la ligne, affaiblis en dessous, jamais hors du cadre.
        const [top, bottom] = way === 'up' ? [box.y, line] : [line + label, box.y + box.height];
        expect(y).toBeGreaterThanOrEqual(top - 0.01);
        expect(y + side).toBeLessThanOrEqual(bottom + 0.01);
      }
      for (const [i, a] of tiles.entries())
        for (const b of tiles.slice(i + 1)) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), `${a.tile.name} ${b.tile.name}`).toBeGreaterThanOrEqual(side);
    }
  });

  it('dessine le récapitulatif d’un patch', async () => {
    const t = createTranslator({ locale: 'fr', messages });
    const image = await patchCard(patches.current, 'fr', t as unknown as Parameters<typeof patchCard>[2]);
    if (process.env.CARD_OUT) await sharp(image).toFile(process.env.CARD_OUT.replace('.jpg', '-patch.jpg'));
    const { width, height, format } = await sharp(image).metadata();
    expect({ width, height, format }).toEqual({ ...CARD, format: 'jpeg' });
    const { channels } = await sharp(image).extract({ left: 56, top: 400, width: 1088, height: 200 }).stats();
    expect(channels[1].stdev).toBeGreaterThan(30);
  }, 30_000);
});
