'use client';

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
// Les classes de la page Méta : ses règles (tri par colonne, filtre de style, tiers bas, recherche) visent
// ces classes-là, il faut donc les mêmes ici.
import styles from '@/app/[locale]/meta/page.module.css';
import type { MetaGroupData } from '@/lib/meta-list';
import { CompRow } from './CompRow';

/**
 * Un groupe de la page Méta : la lettre du tier (ou « Peu jouées »), sa note, puis ses compos. Composant client,
 * pour deux raisons : la page lui passe des données compactes (et non l'arbre HTML de chaque ligne, recopié en
 * entier dans les données de la page), et LowTiers l'affiche pour les tiers bas chargés à la demande, à
 * l'identique des tiers S, A et B.
 */
export function MetaGroup({ group }: { group: MetaGroupData }) {
  const t = useTranslations('metaPage');
  const { tier, rows } = group;
  const label = tier === 'rare' ? undefined : t('tierTitle', { tier });
  return (
    <div
      id={`tier-${tier}`}
      className={styles.group}
      data-group={tier}
      data-tier={tier}
      data-styles={group.styles.join(' ')}
    >
      <div className={styles.tierHead}>
        <h2 className={styles.tierTitle}>
          {tier === 'rare' ? (
            t('rareShort')
          ) : (
            <>
              <span className={styles.letter} data-tier={tier} aria-hidden="true">
                {tier}
              </span>
              <span className="sr-only">{label}</span>
            </>
          )}
        </h2>
        <p className={styles.tierNote}>{tier === 'rare' ? t('rareNote') : t(`tierNote.${tier}`)}</p>
      </div>
      <ul className={styles.rows}>
        {rows.map(({ id, style, search, ranks, ...row }) => (
          <li
            key={id}
            className={styles.item}
            data-tier={tier}
            data-tier-label={label}
            data-style={style}
            data-search={search}
            style={{ '--by-top4': ranks.top4, '--by-win': ranks.win, '--by-play': ranks.play } as CSSProperties}
          >
            <CompRow {...row} />
          </li>
        ))}
      </ul>
    </div>
  );
}
