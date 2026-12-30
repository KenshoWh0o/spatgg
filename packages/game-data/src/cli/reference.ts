/**
 * Fiche de référence du set en cours, en markdown : `pnpm data:reference` (à la racine du dépôt).
 * Écrit docs/tft/set<N>-reference.md à partir de data/current.json, sans accès au réseau.
 * Le fichier sert au dossier d'expertise (docs/tft/expertise-tft.md) : on le régénère à chaque patch.
 */
import fs from 'node:fs';
import { itemText } from '../build';
import { toPlain } from '../cdragon';
import { augmentTierOdds } from '../rules';
import type { AugmentTier, GameData, ItemStatKey, LocalizedRich } from '../types';

const data = JSON.parse(fs.readFileSync(new URL('../../data/current.json', import.meta.url), 'utf8')) as GameData;
const set = data.meta.set;
const rich = (t: LocalizedRich | null) => (t ? toPlain(t.fr).replace(/\n+/g, ' ').replace(/\|/g, '/').trim() : '');
const STATS: Record<ItemStatKey, [string, boolean]> = {
  ad: ['AD', true],
  ap: ['AP', false],
  as: ["vitesse d'attaque", true],
  crit: ['chances de coup critique', true],
  hp: ['PV', false],
  armor: ['armure', false],
  mr: ['résistance magique', false],
  manaRegen: ['régénération de mana', false],
  manaStart: ['mana de départ', false],
  omnivamp: ['omnivampirisme', true],
  damageAmp: ['dégâts infligés', true],
  durability: ['durabilité', true],
};
const statLine = (list: { key: ItemStatKey; value: number }[]) =>
  list
    .map(({ key, value }) => {
      const [label, percent] = STATS[key];
      const n = percent || key === 'ap' ? Math.round(value * 100) : value;
      return `+${n}${percent ? ' %' : ''} ${label}`;
    })
    .join(', ');

const champion = new Map(data.champions.map((c) => [c.id, c]));
const trait = new Map(data.traits.map((t) => [t.id, t]));
const item = new Map(data.items.map((i) => [i.id, i]));
const unlock = new Map(data.unlocks.map((u) => [u.champion, u]));
const fr = (o: { name: { fr: string } } | undefined, id: string) => o?.name.fr ?? id;
const clean = (s: string) => itemText(s ?? '', 'fr').replace(/\|/g, '/');
const pct = (n: number) => `${(n * 100).toFixed(1).replace('.', ',')} %`;
const STYLE = ['', 'bronze', 'argent', 'unique', 'or', 'prismatique'];

const out: string[] = [];
const line = (s = '') => out.push(s);

line(`# Set ${set} (${data.meta.setName.fr}) : fiche de référence`);
line();
line(`> Fichier **généré** par \`pnpm data:reference\` le ${data.meta.generatedAt.slice(0, 10)} (patch ${data.meta.patch}). Ne pas le modifier à la main : corriger les données, puis régénérer.`);
line('>');
line('> Statuts des sources (détail dans `expertise-tft.md`, section 0) :');
line('> - noms, coûts, icônes, augments : Data Dragon (**officiel**) ;');
line('> - types de chaque champion : **déduits** de parties réelles (API Riot) ;');
line('> - rôles, portées, statistiques, sorts, paliers, effets, rencontres, rangs d\'augment, boutique, XP et réserve : **fichiers du jeu**, export de CommunityDragon ;');
line('> - conditions de déblocage : Data Dragon (**officiel**) ;');
line('> - recettes d\'emblèmes : Blitz, lu dans les fichiers du jeu (**communautaire**).');
line();
line('Textes en français tels que fournis par le jeu. « 300/350/475 » donne la valeur à 1, 2 et 3 étoiles. « (variable) » remplace une valeur que le jeu calcule en partie ; « 16+ » donne sa base.');
line();

// 1. Champions par coût
line('## 1. Champions par coût');
line();
const costs = [...new Set(data.champions.map((c) => c.cost))].sort((a, b) => a - b);
for (const cost of costs) {
  const list = data.champions.filter((c) => c.cost === cost).sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'));
  line(`### ${cost} PO (${list.length} champions)`);
  line();
  line('| Champion | Types | Rôle | Portée | Mana | PV | AD | Vitesse | Armure / RM | Sort | Déblocable |');
  line('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const c of list) {
    const traits = c.traits.map((t) => fr(trait.get(t), t)).join(', ');
    const forms = c.forms.length ? ` (formes : ${c.forms.map((t) => fr(trait.get(t), t)).join(' → ')})` : '';
    const spell = c.ability ? `**${c.ability.name.fr}** : ${rich(c.ability.text)}` : 'inconnu';
    line(
      `| ${c.name.fr} | ${traits}${forms} | ${c.role ?? 'inconnu'} | ${c.range} | ${c.mana.join('/')} | ${c.stats.hp ?? '?'} | ${c.stats.ad} | ${String(c.stats.as).replace('.', ',')} | ${c.stats.armor} / ${c.stats.mr} | ${spell} | ${c.unlockable ? 'oui' : 'non'} |`,
    );
  }
  line();
}

// 2. Types
line('## 2. Types (traits) et paliers');
line();
line('Paliers : nombre d\'unités (ou de niveaux d\'étoiles pour K/DA), puis effet donné par le texte du jeu. Un type « unique » appartient à un seul champion.');
line();
const sortedTraits = [...data.traits].sort((a, b) => Number(a.unique) - Number(b.unique) || a.name.fr.localeCompare(b.name.fr, 'fr'));
for (const t of sortedTraits) {
  const holders = data.champions.filter((c) => c.traits.includes(t.id) || c.forms.includes(t.id)).map((c) => `${c.name.fr} (${c.cost})`);
  line(`### ${t.name.fr}${t.unique ? ' (unique)' : ''}`);
  line();
  if (holders.length) line(`Champions : ${holders.join(', ')}.`);
  if (t.variable) line('Ce type change de champions à chaque partie.');
  if (t.countsStars) line('Ce type compte les niveaux d\'étoiles, pas le nombre de champions.');
  if (rich(t.text)) line(`Effet : ${rich(t.text)}`);
  line();
  const styles = new Map(t.tiers.map((x) => [x.minUnits, STYLE[x.style] ?? `style ${x.style}`]));
  for (const row of t.rows) line(`- ${row.min}${styles.has(row.min) ? ` (${styles.get(row.min)})` : ''} : ${rich(row.text)}`);
  if (!t.rows.length) line(`- Paliers : ${t.tiers.map((x) => x.minUnits).join(', ') || 'aucun'}.`);
  line();
}

// 3. Déblocages
line('## 3. Champions à débloquer');
line();
line('Condition : texte du jeu. « Niveau » : niveau de joueur exigé par le jeu (0 = aucun). Un champion débloqué apparaît dans la case la plus à droite de la boutique au prochain rafraîchissement (notes 19.1, officiel).');
line();
line('| Champion | Coût | Niveau | Condition(s) |');
line('|---|---|---|---|');
const unlocks = [...data.unlocks].sort((a, b) => (champion.get(a.champion)?.cost ?? 0) - (champion.get(b.champion)?.cost ?? 0) || fr(champion.get(a.champion), a.champion).localeCompare(fr(champion.get(b.champion), b.champion), 'fr'));
for (const u of unlocks) {
  const c = champion.get(u.champion);
  const conditions = u.conditions.map((x) => clean(x.description.fr)).join(u.every ? ' **et** ' : ' **ou** ');
  line(`| ${fr(c, u.champion)} | ${c?.cost ?? '?'} | ${u.requiredPlayerLevel || '—'} | ${conditions} |`);
}
line();

// 4. Rencontres
line('## 4. Rencontres d\'ouverture');
line();
line('Une rencontre est tirée au début de chaque partie. Probabilité : poids de tirage écrit dans les fichiers du jeu.');
line();
line('| Rencontre | Hôte | Effet | Probabilité |');
line('|---|---|---|---|');
for (const e of [...data.encounters].sort((a, b) => (b.chance ?? 0) - (a.chance ?? 0))) {
  line(`| ${e.name.fr} | ${e.host ? fr(champion.get(e.host), e.host) : '—'} | ${clean(e.text.fr)} | ${e.chance == null ? 'inconnue' : pct(e.chance)} |`);
}
line();
const tierName: Record<AugmentTier, string> = { silver: 'argent', gold: 'or', prismatic: 'prismatique' };
const total = data.augmentTiers.reduce((sum, s) => sum + s.weight, 0);
line('### Rangs des trois augments');
line();
line('Hors rencontre qui les impose. Le jeu tire une suite complète au début de la partie : le premier rang renseigne sur les suivants.');
line();
line('| Déjà vus | Argent | Or | Prismatique |');
line('|---|---|---|---|');
const seen: AugmentTier[][] = [[], ['silver'], ['gold'], ['prismatic'], ...(['silver', 'gold', 'prismatic'] as const).flatMap((a) => (['silver', 'gold', 'prismatic'] as const).map((b) => [a, b] as AugmentTier[]))];
for (const list of seen) {
  const odds = augmentTierOdds(data.augmentTiers, list);
  if (odds) line(`| ${list.length ? list.map((t) => tierName[t]).join(', puis ') : 'aucun'} | ${pct(odds.silver)} | ${pct(odds.gold)} | ${pct(odds.prismatic)} |`);
}
line();
line('| Suite complète | Probabilité |');
line('|---|---|');
for (const s of [...data.augmentTiers].sort((a, b) => b.weight - a.weight)) line(`| ${s.tiers.map((t) => tierName[t]).join(', ')} | ${pct(s.weight / total)} |`);
line();

// 5. Objets
line('## 5. Objets');
line();
const components = data.items.filter((i) => i.kind === 'component');
line(`Composants (${components.length}) : ${components.map((i) => i.name.fr).join(', ')}.`);
line();
for (const [kind, title] of [['standard', 'Objets complets'], ['emblem', 'Emblèmes']] as const) {
  const list = data.items.filter((i) => i.kind === kind).sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'));
  line(`### ${title} (${list.length})`);
  line();
  line('| Objet | Recette | Effet |');
  line('|---|---|---|');
  for (const i of list) {
    const recipe = i.recipe ? i.recipe.map((r) => fr(item.get(r), r)).join(' + ') : i.elusive ? 'ne se fabrique pas' : 'inconnue';
    line(`| ${i.name.fr} | ${recipe} | ${[statLine(i.stats), rich(i.text)].filter(Boolean).join('. ') || 'inconnu'} |`);
  }
  line();
}
for (const [kind, title] of [['radiant', 'Objets radieux'], ['artifact', 'Artefacts'], ['other', 'Autres (consommables, objets d\'augments, etc.)']] as const) {
  const list = data.items.filter((i) => i.kind === kind).sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'));
  line(`### ${title} (${list.length})`);
  line();
  for (const i of list) line(`- **${i.name.fr}** : ${[statLine(i.stats), rich(i.text)].filter(Boolean).join('. ') || 'effet inconnu'}`);
  line();
}

// 6. Boutique et niveaux
const shop = data.shop;
line('## 6. Boutique, réserve et niveaux');
line();
line(`Probabilités par case de boutique (statut : ${shop.oddsStatus}).`);
line();
line('| Niveau | 1 PO | 2 PO | 3 PO | 4 PO | 5 PO |');
line('|---|---|---|---|---|---|');
for (const l of shop.levels) line(`| ${l.level} | ${l.odds.map((o) => `${o} %`).join(' | ')} |`);
line();
line(`Exemplaires par champion (statut : ${shop.copiesStatus}) : ${Object.entries(shop.copiesPerChampion).map(([c, n]) => `${c} PO : ${n}`).join(' ; ')}.`);
line();
line(`XP pour passer au niveau suivant (statut : ${shop.xpStatus}) : ${Object.entries(shop.xpToNext).map(([l, n]) => `${l}→${Number(l) + 1} : ${n}`).join(' ; ')}.`);
line();
for (const n of shop.notes) line(`- ${n.fr}`);
line();

// 7. Augments
line(`## 7. Augments (${data.augments.length})`);
line();
line('Rang : fichiers du jeu. « À venir » : présent dans Data Dragon sans être proposé dans ce patch.');
line();
const TIER = { silver: 'Argent', gold: 'Or', prismatic: 'Prismatique' } as const;
for (const tier of ['silver', 'gold', 'prismatic', null] as const) {
  const list = data.augments.filter((a) => a.tier === tier).sort((x, y) => x.name.fr.localeCompare(y.name.fr, 'fr'));
  if (!list.length) continue;
  line(`### ${tier ? TIER[tier] : 'À venir'} (${list.length})`);
  line();
  for (const a of list) line(`- **${a.name.fr}** : ${rich(a.text)}`);
  line();
}

const target = new URL(`../../../../docs/tft/set${set}-reference.md`, import.meta.url);
fs.mkdirSync(new URL('.', target), { recursive: true });
fs.writeFileSync(target, `${out.join('\n')}\n`);
console.log(`Écrit : docs/tft/set${set}-reference.md (${out.length} lignes).`);
