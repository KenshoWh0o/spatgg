/**
 * Fiche de référence du set en cours, en markdown : `pnpm data:reference` (à la racine du dépôt).
 * Écrit docs/tft/set<N>-reference.md à partir de data/current.json (nos données) et des textes
 * des types et des rencontres de Blitz (lus dans les fichiers du jeu, source communautaire).
 * Le fichier sert au dossier d'expertise (docs/tft/expertise-tft.md) : on le régénère à chaque patch.
 */
import fs from 'node:fs';
import { itemText } from '../build';
import { getJson } from '../ddragon';
import type { GameData } from '../types';

type BlitzTrait = {
  apiKey: string;
  name: string;
  type: string;
  description: string;
  bonuses: { needed: number; max: number | null; style: number; effect: string }[];
};
type BlitzEncounter = { apiName: string; name: string; description: string; chance: number };

const data = JSON.parse(fs.readFileSync(new URL('../../data/current.json', import.meta.url), 'utf8')) as GameData;
const set = data.meta.set;
const blitz = (kind: string) => `https://utils.iesdev.com/static/json/tftTest/set${set}/fr_fr/${kind}`;

const blitzTraits = Object.values(await getJson<Record<string, BlitzTrait>>(blitz('traits')));
const blitzEncounters = await getJson<BlitzEncounter[]>(blitz('encounters'));
const traitText = new Map(blitzTraits.map((t) => [t.apiKey, t]));
const encounterChance = new Map(blitzEncounters.map((e) => [e.apiName, e.chance]));
const encounterText = new Map(blitzEncounters.map((e) => [e.apiName, e.description]));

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
line('> - types de chaque champion et paliers : **déduits** de parties réelles (API Riot) ;');
line('> - conditions de déblocage et textes des rencontres : fichiers de traduction du jeu (**officiel**, rattachement par nos soins) ;');
line('> - recettes et effets des objets, textes des types, probabilités des rencontres : Blitz, lu dans les fichiers du jeu (**communautaire**) ;');
line('> - probabilités de boutique et XP : tables communautaires concordantes, sauf mention « officiel ».');
line();
line('Textes en français tels que fournis par le jeu ou par Blitz. « (variable) » remplace une valeur que le texte calcule en partie. Certains textes de Blitz sont restés en anglais dans la version française du jeu : ils sont reproduits tels quels.');
line();

// 1. Champions par coût
line('## 1. Champions par coût');
line();
const costs = [...new Set(data.champions.map((c) => c.cost))].sort((a, b) => a - b);
for (const cost of costs) {
  const list = data.champions.filter((c) => c.cost === cost).sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'));
  line(`### ${cost} PO (${list.length} champions)`);
  line();
  line('| Champion | Types | Déblocable |');
  line('|---|---|---|');
  for (const c of list) {
    const traits = c.traits.map((t) => fr(trait.get(t), t)).join(', ');
    const forms = c.forms.length ? ` (formes : ${c.forms.map((t) => fr(trait.get(t), t)).join(' → ')})` : '';
    line(`| ${c.name.fr} | ${traits}${forms} | ${c.unlockable ? 'oui' : 'non'} |`);
  }
  line();
}

// 2. Types
line('## 2. Types (traits) et paliers');
line();
line('Paliers : nombre d\'unités (ou de niveaux d\'étoiles pour K/DA) observé dans les parties, puis effet donné par le texte du jeu. Un type « unique » appartient à un seul champion.');
line();
const sortedTraits = [...data.traits].sort((a, b) => Number(a.unique) - Number(b.unique) || a.name.fr.localeCompare(b.name.fr, 'fr'));
for (const t of sortedTraits) {
  const b = traitText.get(t.id);
  const holders = data.champions.filter((c) => c.traits.includes(t.id) || c.forms.includes(t.id)).map((c) => `${c.name.fr} (${c.cost})`);
  const kind = b?.type === 'origin' ? 'origine' : b?.type === 'class' ? 'classe' : 'type';
  line(`### ${t.name.fr}${t.unique ? ' (unique)' : ''}, ${kind}`);
  line();
  if (holders.length) line(`Champions : ${holders.join(', ')}.`);
  if (t.variable) line('Ce type change de champions à chaque partie.');
  if (t.countsStars) line('Ce type compte les niveaux d\'étoiles, pas le nombre de champions.');
  if (b?.description) line(`Effet : ${clean(b.description)}`);
  line();
  if (b?.bonuses.length) {
    for (const x of b.bonuses) {
      const range = x.max && x.max !== x.needed ? `${x.needed} à ${x.max}` : `${x.needed}`;
      line(`- ${range} (${STYLE[x.style] ?? `style ${x.style}`}) : ${clean(x.effect)}`);
    }
  } else {
    line(`- Paliers observés : ${t.tiers.map((x) => x.minUnits).join(', ') || 'aucun'} (texte de l'effet introuvable).`);
  }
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
  const conditions = u.conditions.map((x) => clean(x.description.fr)).join(' **ou** ');
  line(`| ${fr(c, u.champion)} | ${c?.cost ?? '?'} | ${u.requiredPlayerLevel || '—'} | ${conditions} |`);
}
line();

// 4. Rencontres
line('## 4. Rencontres d\'ouverture');
line();
line('Probabilité : part de chaque rencontre dans le tirage, selon Blitz (communautaire, non publiée par Riot). Effet : texte du jeu rattaché par nos soins ; quand il manque, texte de Blitz, marqué « (Blitz) ».');
line();
line('| Rencontre | Hôte | Effet | Probabilité |');
line('|---|---|---|---|');
const encounters = [...data.encounters].sort((a, b) => (encounterChance.get(b.id) ?? 0) - (encounterChance.get(a.id) ?? 0));
for (const e of encounters) {
  const chance = encounterChance.get(e.id);
  const fallback = encounterText.get(e.id);
  const text = e.description ? clean(e.description.fr) : fallback ? `${clean(fallback)} (Blitz)` : 'texte introuvable';
  line(`| ${e.name.fr} | ${e.host ? fr(champion.get(e.host), e.host) : '—'} | ${text} | ${chance == null ? 'inconnue' : pct(chance)} |`);
}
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
    line(`| ${i.name.fr} | ${recipe} | ${i.description ? clean(i.description.fr) : 'inconnu'} |`);
  }
  line();
}
for (const [kind, title] of [['radiant', 'Objets radieux'], ['artifact', 'Artefacts'], ['other', 'Autres (consommables, objets d\'augments, etc.)']] as const) {
  const list = data.items.filter((i) => i.kind === kind).sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'));
  line(`### ${title} (${list.length})`);
  line();
  for (const i of list) line(`- **${i.name.fr}** : ${i.description ? clean(i.description.fr) : 'effet inconnu'}`);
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
line('Liste Data Dragon (officiel). Elle contient aussi des augments d\'anciens sets encore présents dans le fichier : leur présence ici ne prouve pas qu\'ils sont proposés en partie.');
line();
for (const a of [...data.augments].sort((x, y) => x.name.fr.localeCompare(y.name.fr, 'fr'))) {
  line(`- **${a.name.fr}** : ${clean(a.description.fr)}`);
}
line();

const target = new URL(`../../../../docs/tft/set${set}-reference.md`, import.meta.url);
fs.mkdirSync(new URL('.', target), { recursive: true });
fs.writeFileSync(target, `${out.join('\n')}\n`);
console.log(`Écrit : docs/tft/set${set}-reference.md (${out.length} lignes).`);
