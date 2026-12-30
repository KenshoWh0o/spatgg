import { describe, expect, it } from 'vitest';
import data from '../data/current.json' with { type: 'json' };
import { itemText, plainText } from '../src/build';
import { checkGameData } from '../src/check';
import { toPlain } from '../src/cdragon';
import { augmentTierOdds } from '../src/rules';
import patchFile from '../data/patches.json' with { type: 'json' };
import type { GameData, PatchData } from '../src/types';

const game = data as unknown as GameData;
const patches = patchFile as unknown as PatchData;
const champion = (id: string) => game.champions.find((c) => c.id === id)!;

describe('données générées', () => {
  it('passent les contrôles sans erreur', () => {
    expect(checkGameData(game).errors).toEqual([]);
  });

  it('ont un nom français et anglais pour chaque élément', () => {
    for (const list of [game.champions, game.traits, game.items, game.augments, game.encounters]) {
      for (const e of list) {
        expect(e.name.fr, e.id).not.toBe('');
        expect(e.name.en, e.id).not.toBe('');
      }
    }
  });

  it('corrigent les noms que Riot a laissés sans traduction ou sans apostrophe', () => {
    const name = (id: string) => game.items.find((i) => i.id === id)!.name;
    expect(name('DA_TacticiansCrown')).toEqual({ fr: 'Couronne du Tacticien', en: "Tactician's Crown" });
    expect(name('DA_TacticiansShield')).toEqual({ fr: 'Bouclier du Tacticien', en: "Tactician's Shield" });
  });

  it('ne gardent ni compteur de partie en cours, ni répétition des statistiques d’un composant', () => {
    const texts: string[] = [];
    const collect = (value: unknown) => {
      if (typeof value === 'string') texts.push(value);
      else if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === 'object') Object.values(value).forEach(collect);
    };
    collect([game.champions.map((c) => c.ability), game.traits, game.items, game.augments]);
    // « (Célébrité actuelle : 0/175) », « (Total : 0) », « Score actuel : 0 » : l'état d'une partie, pas une règle.
    for (const text of texts) {
      expect(text).not.toMatch(/\(\D*0\/\d+\)|:\s0(?!\d|,)/);
      // L'icône de la pièce puis « 1 PO » : l'unité ne s'écrit qu'une fois.
      expect(text).not.toMatch(/\bPO \d+\s?PO\b|\bgold \d+\s?gold\b/);
    }
    const illaoi = game.champions.find((c) => c.id === 'DA_Illaoi19')!;
    expect(illaoi.ability!.text.fr.at(-1)).toMatch(/générant 1\s?PO à la place\.$/);
    for (const item of game.items.filter((i) => i.kind === 'component')) expect(item.text).toBeNull();
  });

  it('disent si une condition de déblocage suffit ou s’il les faut toutes', () => {
    const unlock = (id: string) => game.unlocks.find((u) => u.champion === id)!;
    // Malzahar « a infligé 60000 dégâts et vous possédez les 5 instruments » : les deux (texte de son trait).
    expect(unlock('DA_BaronNashor19').every).toBe(true);
    // Quatre victoires de suite ou trois défaites de suite : l'une exclut l'autre.
    expect(unlock('DA_Rakan19').every).toBe(false);
  });

  it('donnent des probabilités de boutique qui totalisent 100 %', () => {
    for (const row of game.shop.levels) expect(row.odds.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('ont un statut pour chaque information non officielle', () => {
    for (const c of game.champions) expect(['official', 'files', 'derived', 'community', 'unknown']).toContain(c.traitsStatus);
    expect(game.shop.oddsStatus).toBe('files');
    expect(game.shop.copiesStatus).toBe('files');
    expect(game.shop.xpStatus).toBe('files');
  });

  it('donnent à chacun des 94 champions un code du planificateur unique, lu dans les fichiers du jeu', () => {
    expect(game.champions).toHaveLength(94);
    const codes = game.champions.map((c) => c.plannerCode);
    expect(codes).not.toContain(null);
    expect(new Set(codes).size).toBe(94);
    expect(champion('DA_Graves19').plannerCode).toBe(1097);
    expect(champion('DA_Nasus19').plannerCode).toBe(1098);
    expect(champion('DA_Mordekaiser19').plannerCode).toBe(1099);
    expect(champion('DA_Jinx19').plannerCode).toBe(1033);
  });

  it('donnent à chaque champion un rôle, une portée, un sort et une illustration', () => {
    for (const c of game.champions) {
      expect(c.role, c.id).toBeTruthy();
      expect(c.range, c.id).toBeGreaterThan(0);
      expect(c.ability?.name.fr, c.id).toBeTruthy();
      expect(toPlain(c.ability!.text.fr).length, c.id).toBeGreaterThan(20);
      expect(c.art, c.id).toMatch(/^\/game\/19\.2\/art\//);
      expect(c.icon, c.id).toMatch(/^\/game\/19\.2\/champions\//);
    }
  });

  it('disent « inconnu » plutôt que 0 quand les fichiers ne donnent pas les PV', () => {
    const unknown = game.champions.filter((c) => c.stats.hp == null).map((c) => c.id);
    expect(unknown.sort()).toEqual(['DA_Locke19', 'DA_Shyvana19', 'DA_Sona19', 'DA_Tibbers19']);
    expect(game.champions.some((c) => c.stats.hp === 0)).toBe(false);
  });

  it('nomment le champion qui présente une rencontre', () => {
    const host = (id: string) => game.encounters.find((e) => e.id === id)?.host;
    expect(host('DA_19_GoldenGala')).toBe('DA_Mel19');
    expect(host('DA_19_SalvagerEncounter')).toBe('DA_Gwen19');
    expect(host('DA_19_2CostStart')).toBeNull();
    for (const e of game.encounters) expect(e.text.fr, e.id).toMatch(/\S/);
  });

  it('ne laissent ni balise, ni variable, ni espace double dans les textes du jeu', () => {
    const texts = [
      ...game.champions.map((c) => [c.id, c.ability!.text] as const),
      ...game.items.flatMap((i) => (i.text ? [[i.id, i.text] as const] : [])),
      ...game.augments.map((a) => [a.id, a.text] as const),
      ...game.traits.flatMap((t) => [...(t.text ? [[t.id, t.text] as const] : []), ...t.rows.map((r) => [t.id, r.text] as const)]),
    ];
    expect(texts.length).toBeGreaterThan(600);
    for (const [id, text] of texts)
      for (const lang of ['fr', 'en'] as const) expect(toPlain(text[lang]), `${id} ${lang}`).not.toMatch(/[<>@{}%]i:|<[a-z/]|@[A-Za-z]|\{\{|undefined|NaN/);
  });

  it('comprennent les emblèmes du set absents de Data Dragon', () => {
    const manager = game.items.find((i) => i.id === 'DA_Manager19_Emblem');
    const hyperpop = game.items.find((i) => i.id === 'DA_GlitterBomb19_Emblem');
    expect(manager).toMatchObject({ name: { fr: 'Emblème de Manager' }, kind: 'emblem', trait: 'DA_Manager19', elusive: true });
    expect(hyperpop).toMatchObject({ kind: 'emblem', elusive: true });
    expect(hyperpop!.trait).toBeTruthy();
  });

  it('portent les chiffres du 19.2 et la liste de ce qui a changé', () => {
    expect(toPlain(champion('DA_Annie19').ability!.text.fr)).toContain('300/350/475');
    const annie = patches.current.changes.find((c) => c.id === 'DA_Annie19');
    expect(annie?.direction).toBe('down');
    expect(patches.current).toMatchObject({ from: '19.1', to: '19.2' });
    expect(patches.current.changes.length).toBeGreaterThan(100);
  });

  it('donnent les chances des rangs d’augment et des rencontres', () => {
    const start = augmentTierOdds(game.augmentTiers, [])!;
    expect(start.silver + start.gold + start.prismatic).toBeCloseTo(1);
    expect(start.gold).toBeCloseTo(71 / 109);
    expect(game.encounters.reduce((sum, e) => sum + (e.chance ?? 0), 0)).toBeCloseTo(1);
    expect(game.encounters.every((e) => e.chance != null)).toBe(true);
  });

  it('nettoient les balises de texte du jeu', () => {
    expect(plainText('Gagnez <img id="Icon.KDA"/> K/DA<br>vite')).toBe('Gagnez K/DA vite');
    // Icônes de statistique retirées, valeur calculée en jeu (« ? ») écrite en clair, vraie question gardée.
    expect(itemText('%i:scaleAD% +<bright>10%</bright> AD', 'en')).toBe('+10% AD');
    expect(itemText('Ally Healing: ?', 'en')).toBe('Ally Healing: (varies)');
    expect(itemText('Attacks deal ? bonus damage.', 'fr')).toBe('Attacks deal (variable) bonus damage.');
    expect(itemText('...why else would it be here?', 'en')).toBe('...why else would it be here?');
  });
});
