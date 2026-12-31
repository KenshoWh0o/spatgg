import type { UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import type { CompBrief } from './tools';

/** Un morceau d'un texte du jeu ; un trait ou un champion cité mène à sa page. */
export type TextPart = { text: string; tip?: string; href?: string };
export type Unlockable = UnitView & {
  href: string;
  traits: TraitView[];
  /** Ce qu'il faut faire, avec les mots du jeu. */
  parts: TextPart[];
  /** Niveau minimum pour le débloquer, 0 s'il n'y en a pas. */
  level: number;
  /** Part des plateaux finaux où il est, et leur place moyenne. */
  pick: number;
  avg: number | null;
  /** Trop peu de plateaux pour s'y fier. */
  thin: boolean;
  comps: string[];
  /** Ce que la recherche lit : ses noms, ses traits, sa condition, ses compos. */
  keys: string;
};
export type UnlocksData = {
  /** Par coût, du plus au moins joué. */
  units: Unlockable[];
  /** Chaque compo citée, une fois, avec le trait qui la nomme. */
  comps: Record<string, CompBrief & { badge: TraitView | null }>;
};
