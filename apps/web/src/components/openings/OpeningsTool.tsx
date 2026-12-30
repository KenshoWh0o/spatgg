'use client';

import { startTransition, useMemo, useOptimistic, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { JumpNav } from '@/components/ui/JumpNav';
import { encounterOf, fitSeen, forcedSeries, NOTHING, readOpening, writeOpening, type Opening, type OpeningsData } from '@/lib/openings';
import { Encounters } from './Encounters';
import { Reels } from './Reels';
import styles from './OpeningsTool.module.css';

type Props = { data: OpeningsData; children: ReactNode };

/** L'adresse garde la rencontre et les augments vus. */
export function OpeningsToolFromUrl(props: Props) {
  const { data } = props;
  const params = useSearchParams();
  const [opening, show] = useOptimistic(useMemo(() => readOpening(params, data), [params, data]));
  const change = (next: Opening) =>
    startTransition(() => {
      show(next);
      const query = writeOpening(next);
      window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
    });
  return <OpeningsTool {...props} opening={opening} onOpening={change} />;
}

/** Début de partie : la rencontre, le rang des trois augments, les champions à débloquer. */
export function OpeningsTool({
  data,
  children,
  opening = { encounter: null, seen: NOTHING },
  onOpening = () => {},
}: Props & { opening?: Opening; onOpening?: (opening: Opening) => void }) {
  const t = useTranslations('openings');
  const { encounter, seen } = opening;
  const set = (next: Opening) =>
    onOpening({ ...next, seen: fitSeen(forcedSeries(data.series, encounterOf(next.encounter, data)?.forced ?? null), next.seen) });
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
      </header>
      <JumpNav
        className={styles.jump}
        label={t('sections.label')}
        items={[
          { id: 'rencontres', label: t('sections.encounters') },
          { id: 'augments', label: t('sections.augments') },
          { id: 'debloquer', label: t('sections.unlocks') },
        ]}
      />
      <div className={styles.game}>
        <Encounters data={data} chosen={encounter} onChoose={(id) => set({ encounter: id, seen })} />
        <Reels
          data={data}
          encounter={encounterOf(encounter, data)}
          seen={seen}
          onSeen={(next) => set({ encounter, seen: next })}
          onClear={() => set({ encounter: null, seen: NOTHING })}
        />
      </div>
      {children}
    </div>
  );
}
