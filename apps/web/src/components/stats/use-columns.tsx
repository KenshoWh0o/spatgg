import { useLocale, useTranslations } from 'next-intl';
import { Equalizer } from '@/components/stage/Equalizer';
import { Moved } from '@/components/stage/Moved';
import { numbers } from '@/lib/format';
import { THIN, type Result } from '@/lib/stat-rows';
import { Mean, type Column } from './DataTable';

type Named = 'avg' | 'vsCost' | 'full' | 'top4' | 'win' | 'pick' | 'delta' | 'perGame';

/** Le titre d'une colonne, son nom entier et ce qu'elle mesure. */
export function useNamed() {
  const t = useTranslations('statsPage');
  return (key: Named) => ({ key, label: t(`columns.${key}`), name: t(`sorts.${key}`), hint: t(`hints.${key}`) });
}

/** Les colonnes que champions et objets ont en commun, et de quoi écrire les autres de la même façon. */
export function useColumns<Row extends Result & { id: string }>(previous: string | null) {
  const t = useTranslations('statsPage');
  const units = useTranslations('metaPage.units');
  const n = numbers(useLocale());
  const named = useNamed();
  /** Sous le chiffre du tri, au téléphone : la place moyenne, sauf quand c'est elle qu'on trie. */
  const under = (row: Row) => `${units('place')} ${n.place(row.avg)}`;
  const share = (key: 'top4' | 'win'): Column<Row> => ({ ...named(key), value: (row) => row[key], first: 'down', cell: (row) => n.percent(row[key]), under });
  const avg: Column<Row> = {
    ...named('avg'),
    value: (row) => row.avg,
    cell: ({ avg: now, n: boards, moved }) => (
      <>
        {moved && previous ? (
          <Moved way={moved.way} text={t(moved.way === 'up' ? 'movedUp' : 'movedDown', { patch: previous, before: n.place(moved.before), now: n.place(now) })} />
        ) : null}
        <Mean value={n.place(now)} thin={boards < THIN} />
      </>
    ),
    under: (row) => `${n.percent(row.top4)} ${units('top4')}`,
  };
  const places: Column<Row> = {
    key: 'places',
    label: t('columns.places'),
    name: t('columns.places'),
    hint: t('hints.places'),
    cell: (row) => <Equalizer places={row.places} />,
  };
  return { named, under, avg, top4: share('top4'), win: share('win'), places };
}
