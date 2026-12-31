'use client';

import { startTransition, useEffect, useMemo, useOptimistic, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ToolTop } from '@/components/tools/ToolTop';
import { useRouter } from '@/i18n/navigation';
import { encounterOf, fitSeen, forcedSeries, NOTHING, readOpening, writeOpening, type Opening, type OpeningsData } from '@/lib/openings';
import { Augments } from './Augments';
import { Encounters } from './Encounters';
import styles from './OpeningsTool.module.css';

type Props = { data: OpeningsData; children: ReactNode };

/** L'adresse garde la rencontre et les augments vus. */
export function OpeningsToolFromUrl(props: Props) {
  const { data } = props;
  const params = useSearchParams();
  const router = useRouter();
  // Les champions à débloquer étaient dans cette page : une ancre n'arrive pas au serveur, le navigateur la suit.
  useEffect(() => {
    if (window.location.hash === '#debloquer') router.replace('/tools/unlocks');
  }, [router]);
  const [opening, show] = useOptimistic(useMemo(() => readOpening(params, data), [params, data]));
  const change = (next: Opening) =>
    startTransition(() => {
      show(next);
      const query = writeOpening(next);
      window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
    });
  return <OpeningsTool {...props} opening={opening} onOpening={change} />;
}

/** Rencontres : celle qu'on a, ce qu'elle change, et le rang des trois augments. */
export function OpeningsTool({
  data,
  children,
  opening = { encounter: null, seen: NOTHING },
  onOpening = () => {},
}: Props & { opening?: Opening; onOpening?: (opening: Opening) => void }) {
  const t = useTranslations('tools.openings');
  const { encounter, seen } = opening;
  const set = (next: Opening) =>
    onOpening({ ...next, seen: fitSeen(forcedSeries(data.series, encounterOf(next.encounter, data)?.forced ?? null), next.seen) });
  return (
    <section>
      <ToolTop current="openings" note={t('note')} short={t('short')} />
      <div className={styles.page}>
        <Encounters data={data} chosen={encounter} onChoose={(id) => set({ encounter: id, seen })} />
        <Augments
          data={data}
          encounter={encounterOf(encounter, data)}
          seen={seen}
          onSeen={(next) => set({ encounter, seen: next })}
          onClear={() => set({ encounter: null, seen: NOTHING })}
        />
      </div>
      {children}
    </section>
  );
}
