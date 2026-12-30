import { describe, expect, it } from 'vitest';
import fixture from './fixtures/cdragon.json' with { type: 'json' };
import { itemStats, parseCdragon, renderText, toPlain as plain, type CdFile, type Rich } from '../src/cdragon';
import { diffGames, renderDiff } from '../src/patch-diff';

/** Espaces insécables du jeu ramenées à des espaces simples, pour des attentes lisibles. */
const toPlain = (rich: Rich) => plain(rich).replace(/\u00a0/g, ' ');

const v192 = fixture['19.2'] as unknown as { fr: CdFile; en: CdFile };
const v191 = fixture['19.1'] as unknown as { fr: CdFile; en: CdFile };
const now = parseCdragon(v192, 19);
const before = parseCdragon(v191, 19);

describe('renderText', () => {
  it('remplace une variable par ses valeurs 1★, 2★ et 3★', () => {
    const vars = { Shield: [300, 300, 350, 475, 700, 700, 700] };
    expect(toPlain(renderText('Bouclier de @Shield@ PV.', vars))).toBe('Bouclier de 300/350/475 PV.');
  });

  it("n'écrit qu'une fois une valeur qui ne change pas avec les étoiles, et applique le facteur", () => {
    const vars = { Heal: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2] };
    expect(toPlain(renderText('Soin de @Heal*100@%.', vars))).toBe('Soin de 20%.');
  });

  it('garde la couleur des dégâts, retire les règles et les icônes', () => {
    const vars = { D: 80 };
    const rich = renderText('Inflige <magicDamage>@D@ (%i:scaleAP%)</magicDamage> dégâts.<rules>@D@</rules><br>Fin', vars);
    expect(rich).toEqual(['Inflige ', ['80 (AP)', 'magic'], ' dégâts.\nFin']);
  });

  it('dit « variable » pour une valeur calculée en jeu, et retire une ligne qui ne dit que cela', () => {
    expect(toPlain(renderText('Inflige @X@ dégâts.', { X: null }, 'fr'))).toBe('Inflige (variable) dégâts.');
    expect(toPlain(renderText('Soin de 20%.<br><br>Soins aux alliés : @X@', { X: null }, 'fr'))).toBe('Soin de 20 %.');
    expect(toPlain(renderText('Heals.<br>Ally Healing: @X@', {}, 'en'))).toBe('Heals.');
  });

  it('remplace une valeur calculée par sa base connue', () => {
    const vars = { Missiles: null, Base: [16, 16, 16, 16] };
    expect(toPlain(renderText('Tire @Missiles@ projectiles.', vars, 'fr', { Missiles: 'Base' }))).toBe('Tire 16+ projectiles.');
  });

  it('retire une clé de traduction oubliée et une parenthèse sans valeur connue', () => {
    expect(toPlain(renderText('Gagne 20% de vos PV en XP ({Set19.Trait.X}@X@ XP).', {}, 'fr'))).toBe('Gagne 20 % de vos PV en XP.');
  });

  it('sépare le mot qui remplace une icône, et ne l’écrit pas deux fois', () => {
    const v = { N: 0.03, Boost: 0.5 };
    expect(toPlain(renderText('gagnent @N*100@%%i:scaleCrit% de chances de coup critique.', v, 'fr'))).toBe('gagnent 3 % de chances de coup critique.');
    expect(toPlain(renderText('gain @N*100@%%i:scaleCrit% Critical Strike Chance. At 100%%i:scaleCrit%, she wins.', v, 'en'))).toBe(
      'gain 3% Critical Strike Chance. At 100% crit chance, she wins.',
    );
    expect(toPlain(renderText('(@Boost*100@%%i:scaleAP%)', v, 'fr'))).toBe('(50 % AP)');
  });

  it('décode les entités', () => {
    expect(toPlain(renderText('22&nbsp;armure &amp; plus', {}))).toBe('22 armure & plus');
  });
});

describe('itemStats', () => {
  it('lit les statistiques de base quel que soit leur nom dans les fichiers', () => {
    expect(itemStats({ AttackDamage: 0.35, CriticalStrikeChance: 0.35 })).toEqual([
      { key: 'ad', value: 0.35 },
      { key: 'crit', value: 0.35 },
    ]);
    expect(itemStats({ Base_AttackSpeed: 1.15, Base_MagicResist: 20, EmblemAD: 0 })).toEqual([
      { key: 'as', value: 0.15 },
      { key: 'mr', value: 20 },
    ]);
  });
});

describe('renderDiff', () => {
  it('montre l’avant et l’après à l’endroit de la valeur changée, et rien d’autre', () => {
    const rich = renderDiff('Bouclier de @S@ PV pendant @D@ sec.', { S: [0, 325, 375, 525], D: 4 }, { S: [0, 300, 350, 475], D: 4 }, 'fr');
    expect(rich).toEqual(['Bouclier de ', { from: '325/375/525', to: '300/350/475' }, ' PV pendant 4 sec.']);
  });
});

describe('diffGames', () => {
  const diff = diffGames(before, now);
  const find = (id: string) => diff.find((d) => d.id === id);

  it('retrouve les changements d’Annie du 19.2', () => {
    const annie = find('DA_Annie19')!;
    expect(annie.kind).toBe('champion');
    expect(annie.direction).toBe('down');
    expect(annie.text!.fr.filter((p) => typeof p === 'object' && 'from' in p)).toEqual([
      { from: '325/375/525', to: '300/350/475' },
    ]);
  });

  it('retrouve une hausse d’objet', () => {
    const claw = find('DA_DragonsClaw')!;
    expect(claw.direction).toBe('up');
    expect(claw.text!.en.some((p) => typeof p === 'object' && 'from' in p && p.from === '6' && p.to === '9')).toBe(true);
  });

  it('dit aussi les valeurs changées que le texte ne montre pas', () => {
    const base = structuredClone(before);
    const next = structuredClone(before);
    next.champions.DA_Annie19.values.OnHitEffectiveness = [0.4, 0.4, 0.4];
    base.champions.DA_Annie19.values.OnHitEffectiveness = [0.6, 0.6, 0.6];
    next.champions.DA_Annie19.stats.hp! += 50;
    const [change] = diffGames(base, next);
    expect(change.stats).toEqual([{ key: 'hp', from: base.champions.DA_Annie19.stats.hp, to: next.champions.DA_Annie19.stats.hp }]);
    expect(change.hidden).toEqual([{ name: 'OnHitEffectiveness', from: '0.6', to: '0.4' }]);
  });

  it('donne le nom et, pour un nouvel élément, son texte', () => {
    const base = structuredClone(before);
    delete base.augments.DA_LevelUp;
    const added = diffGames(base, before).find((d) => d.id === 'DA_LevelUp')!;
    expect(added.direction).toBe('added');
    expect(added.name.en).toBe(before.augments.DA_LevelUp.name.en);
    expect(added.full!.en.length).toBeGreaterThan(0);
  });

  it('ne cite pas un élément inchangé', () => {
    expect(find('DA_InfinityEdge')).toBeUndefined();
  });
});

describe('parseCdragon', () => {
  it('lit le sort, le rôle, la portée et le mana', () => {
    const annie = now.champions.DA_Annie19;
    expect(annie.role).toBe('APTank');
    expect(annie.range).toBe(1);
    expect(annie.mana).toEqual([20, 80]);
    expect(annie.ability.name.fr).toBe('On a VRAIMENT mis le feu');
    expect(toPlain(annie.ability.text.fr)).toContain('bouclier de 300/350/475 (AP) PV pendant 4 sec');
    expect(toPlain(before.champions.DA_Annie19.ability.text.en)).toContain('325/375/525');
  });

  it('retrouve un champion par characterName comme par apiName', () => {
    expect(now.champions.DA_Ahri19 ?? now.champions.DA_19_Ahri).toBeDefined();
  });

  it('donne les paliers exacts, dans l’échelle de couleurs de l’API', () => {
    expect(now.traits.DA_KDA19.tiers.map((t) => t.minUnits)).toEqual([3, 5, 7, 10, 13, 15, 21]);
    expect(now.traits.DA_KDA19.tiers.map((t) => t.style)).toEqual([1, 2, 2, 2, 2, 4, 5]);
    expect(now.traits.DA_Jazz19.tiers.map((t) => t.minUnits)).toEqual([2, 3, 4]);
  });

  it('associe à chaque palier son texte', () => {
    const jazz = now.traits.DA_Jazz19;
    expect(toPlain(jazz.intro.fr)).toContain('Pour chaque type actif');
    expect(jazz.rows.map((r) => r.min)).toEqual([2, 3, 4]);
    expect(toPlain(jazz.rows[1].text.fr)).toMatch(/1,5 %/);
    expect(toPlain(jazz.rows[1].text.en)).toMatch(/1\.5%/);
  });

  it('lit les objets et le rang des augments', () => {
    expect(toPlain(now.items.DA_DragonsClaw.text.en)).toContain('9%');
    expect(toPlain(before.items.DA_DragonsClaw.text.en)).toContain('6%');
    expect(now.augments.DA_LevelUp.tier).toBe('prismatic');
  });

  it('ne laisse ni balise ni variable dans aucun texte', () => {
    const texts = [
      ...Object.values(now.champions).flatMap((c) => [c.ability.text.fr, c.ability.text.en]),
      ...Object.values(now.traits).flatMap((t) => [t.intro.fr, t.intro.en, ...t.rows.flatMap((r) => [r.text.fr, r.text.en])]),
      ...Object.values(now.items).flatMap((i) => [i.text.fr, i.text.en]),
      ...Object.values(now.augments).flatMap((a) => [a.text.fr, a.text.en]),
    ].map(toPlain);
    for (const t of texts) expect(t).not.toMatch(/@|<|>|%i:|NaN|undefined|null/);
  });
});
