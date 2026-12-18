'use client';

import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import styles from '@/app/[locale]/meta/page.module.css';
import { loadJson } from '@/lib/json-loader';
import { META_ROWS_EVENT, META_SEARCH_EVENT } from '@/lib/meta-events';
import type { MetaGroupData } from '@/lib/meta-list';
import { MetaGroup } from './MetaGroup';

type Load = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; groups: MetaGroupData[] };

/**
 * Tiers bas de la page Méta (C, D et compos peu jouées) : absents de la page au départ (ils en faisaient les
 * trois quarts du poids), chargés quand on les demande.
 * - Demandés : case « Afficher » cochée ([data-meta-more]) ou recherche non vide ; le CSS de la page les
 *   montre alors, comme avant.
 * - Le téléchargement part dès l'intention (survol ou focus du bouton, focus de la recherche) : au clic, les
 *   lignes sont souvent déjà là.
 * - Ses groupes se rangent avec ceux de S, A et B (conteneur en display: contents). Une fois affichés, ils
 *   restent dans la page : « Masquer » les cache sans rien recharger.
 * - Pendant le chargement, une ligne le dit ; après un échec, un message et un bouton pour réessayer.
 * - data-state dit à la recherche si ces lignes sont dans la page (« shown ») : sinon son compte serait faux.
 */
export function LowTiers() {
  const locale = useLocale();
  const t = useTranslations('metaPage');
  const [load, setLoad] = useState<Load>({ status: 'idle' });
  const [wanted, setWanted] = useState(false);
  const [requested, setRequested] = useState(false);
  const started = useRef(false);

  const fetchGroups = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setLoad({ status: 'loading' });
    loadJson<MetaGroupData[]>(`/api/meta-rows/${locale}`).then(
      // Une centaine de lignes à afficher : rendu interruptible, la page reste réactive.
      (groups) => startTransition(() => setLoad({ status: 'ready', groups })),
      () => {
        started.current = false;
        setLoad({ status: 'error' });
      },
    );
  }, [locale]);

  useEffect(() => {
    // Texte déjà dans le champ : tapé avant que la page soit prête (MetaSearch l'applique aussi au démarrage).
    let search = document.querySelector<HTMLInputElement>('input[data-meta-search]')?.value ?? '';
    const sync = () => {
      const more = document.querySelector<HTMLInputElement>('[data-meta-more] input')?.checked ?? false;
      const now = more || search !== '';
      setWanted(now);
      if (!now) return;
      startTransition(() => setRequested(true));
      fetchGroups();
    };
    const onSearch = (event: Event) => {
      search = (event as CustomEvent<string>).detail;
      sync();
    };
    const onChange = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-meta-more]')) sync();
    };
    const onIntent = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-meta-more], input[data-meta-search]')) {
        fetchGroups();
      }
    };
    document.addEventListener(META_SEARCH_EVENT, onSearch);
    document.addEventListener('change', onChange);
    document.addEventListener('pointerover', onIntent);
    document.addEventListener('focusin', onIntent);
    // Case cochée ou recherche tapée avant que la page soit prête : leur événement est passé, on les lit.
    sync();
    return () => {
      document.removeEventListener(META_SEARCH_EVENT, onSearch);
      document.removeEventListener('change', onChange);
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('focusin', onIntent);
    };
  }, [fetchGroups]);

  const groups = requested && load.status === 'ready' ? load.groups : null;

  // Lignes ajoutées : la recherche recompte ce qu'elle trouve.
  useEffect(() => {
    if (groups) document.dispatchEvent(new Event(META_ROWS_EVENT));
  }, [groups]);

  const loading = wanted && load.status === 'loading';
  return (
    <div className={styles.lowTiers} data-low-tiers="" data-state={groups ? 'shown' : load.status}>
      {groups?.map((group) => <MetaGroup key={group.tier} group={group} />)}
      <p role="status" className={loading ? styles.lowStatus : 'sr-only'}>
        {loading ? t('lowLoading') : null}
      </p>
      {wanted && load.status === 'error' ? (
        <div role="alert" className={styles.lowStatus}>
          <span>{t('lowError')}</span>
          <button type="button" className={styles.retry} onClick={fetchGroups}>
            {t('lowRetry')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
