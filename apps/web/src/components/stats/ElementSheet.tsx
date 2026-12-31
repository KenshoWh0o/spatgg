import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChangeStory, WayTag } from '@/components/patch/ChangeList';
import { Avg } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Fold } from '@/components/ui/Fold';
import { Link } from '@/i18n/navigation';
import type { ChangeView } from '@/lib/changes';
import type { CompLink } from '@/lib/element-sheets';
import { numbers } from '@/lib/format';
import styles from './ElementSheet.module.css';

/** Un bloc toujours ouvert d'une fiche ; les autres se replient au téléphone (ui/Fold). `hint` : ce que disent ses chiffres. */
export function Part({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={styles.part} aria-labelledby={id} data-part={id}>
      <div className={styles.head}>
        <h2 id={id}>{title}</h2>
        {hint ? <p>{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Les compos où l'élément se joue : leur tier, et la place de leurs plateaux où il est. */
export function CompLines({ comps }: { comps: CompLink[] }) {
  const t = useTranslations('elementPage');
  const n = numbers(useLocale());
  return (
    <Lines>
      {comps.map((comp) => (
        <Line
          key={comp.id}
          icon={<Portrait unit={comp.unit} named={false} tip={false} />}
          name={
            <Link href={comp.href} prefetch={false}>
              {comp.names.full}
            </Link>
          }
          detail={comp.perBoard === undefined ? t('inShare', { share: n.percent(comp.freq) }) : t('perBoard', { count: n.short(comp.perBoard) })}
          mark={<TierMark tier={comp.tier} />}
          value={<Avg value={comp.avg} thin={comp.n < 60} />}
        />
      ))}
    </Lines>
  );
}

/** Comment finissent les plateaux où il est, de la 1re à la 8e place. */
export function PlacesFold({ places }: { places: number[] }) {
  const t = useTranslations('comp');
  const n = numbers(useLocale());
  const total = places.reduce((sum, count) => sum + count, 0);
  const summary = t.rich('placesSummary', { first: n.percent(places[0] / total), last: n.percent(places[7] / total), sup: (text) => <sup>{text}</sup> });
  return (
    <Fold title={t('placesTitle')} summary={summary}>
      <Equalizer places={places} size="lg" />
    </Fold>
  );
}

/** Ce que le patch lui a fait, avec la raison donnée par Riot. */
export function PatchFold({ change, patch }: { change: ChangeView | null; patch: string }) {
  const t = useTranslations('elementPage');
  return (
    <Fold title={t('patchTitle', { patch })} summary={change ? <WayTag change={change} /> : t('patchNone')}>
      {change ? <ChangeStory change={change} /> : <p className={styles.quiet}>{t('patchNone')}</p>}
    </Fold>
  );
}
