'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import type { CarrierView, MadeItem } from '@/lib/comp-sheet';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import styles from './ItemsPart.module.css';
import { useLight } from './Light';
import sheet from './Sheet.module.css';

const VIEWS = ['trio', 'solo'] as const;
type ItemsShown = (typeof VIEWS)[number];
/** Combien d'objets on montre pour un porteur dont aucun trio n'est assez joué. */
const HELD = 3;

/** Le choix « Par trois » ou « Un par un », retenu et partagé : les composants nomment les objets montrés. */
export const useItemsView = () => useRemembered<ItemsShown>('fiche-objets', VIEWS, 'trio');

/** Les objets que la page montre pour un porteur, selon le choix. */
export function shownItems({ builds, items }: CarrierView, view: ItemsShown): MadeItem[] {
  if (view === 'solo') return items.map((x) => x.item);
  return builds.length ? builds.flatMap((b) => b.items) : items.slice(0, HELD).map((x) => x.item);
}

/** Qui porte quoi : les trios et leur résultat, ou chaque objet à part. Un composant éclaire les objets qu'il fait. */
export function ItemsPart({ carriers }: { carriers: CarrierView[] }) {
  const t = useTranslations('comp');
  const [view, setView] = useItemsView();
  const { on } = useLight();
  const trio = view === 'trio';
  return (
    <section aria-labelledby="objets" data-part="items" data-lit={on?.kind === 'part' ? '' : undefined} className={styles.part}>
      <div className={`${sheet.head} ${styles.head}`}>
        <h2 id="objets">{t('itemsTitle')}</h2>
        {trio ? <p className={`${sheet.hint} ${styles.sense}`}>{t('itemsHint')}</p> : null}
        <div role="group" aria-label={t('itemsView')} className={`${controls.segments} ${styles.views}`}>
          {VIEWS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={key === view} onClick={() => setView(key)}>
              {t(`views.${key}`)}
            </button>
          ))}
        </div>
      </div>
      {trio ? (
        <p className={`${sheet.hint} ${styles.columns}`} aria-hidden="true">
          <span>{t('firstBuild')}</span>
          <span>{t('nextBuilds')}</span>
        </p>
      ) : (
        <p className={`${sheet.hint} ${styles.solo}`}>{t('soloHint')}</p>
      )}
      <ul className={styles.carriers}>
        {carriers.map((carrier) => (
          <li key={carrier.unit.id}>
            <Link href={carrier.href} className={styles.who}>
              <Portrait unit={carrier.unit} named={false} />
              <span className={styles.name}>
                <b>{carrier.unit.name}</b> <small>{t(carrier.role)}</small>
              </span>
            </Link>
            {trio ? <Trios carrier={carrier} /> : <Singles carrier={carrier} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Made({ item }: { item: MadeItem }) {
  const { on } = useLight();
  return (
    <span className={styles.made} data-made={item.id} data-on={(on?.kind === 'part' && item.from?.includes(on.key)) || undefined}>
      <ItemIcon item={item} />
    </span>
  );
}

function Trios({ carrier }: { carrier: CarrierView }) {
  const t = useTranslations('comp');
  const n = numbers(useLocale());
  if (!carrier.builds.length) {
    const held = shownItems(carrier, 'trio');
    return (
      <p className={`${sheet.hint} ${styles.few}`}>
        {held.length ? (
          <span className={styles.set}>
            {held.map((item) => (
              <Made key={item.id} item={item} />
            ))}
          </span>
        ) : null}
        {t(held.length ? 'noTrio' : 'noItems')}
      </p>
    );
  }
  return (
    <ul className={styles.builds}>
      {carrier.builds.map(({ items, avg, rate }, i) => (
        <li key={i}>
          <span className={styles.set}>
            {items.map((item, k) => (
              <Made key={k} item={item} />
            ))}
          </span>
          <strong>{n.place(avg)}</strong>
          <span className={sheet.hint}>
            {n.percent(rate)} <span className={styles.games}>{t('ofGames')}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Singles({ carrier: { items } }: { carrier: CarrierView }) {
  const t = useTranslations('comp');
  if (!items.length) return <p className={`${sheet.hint} ${styles.few}`}>{t('noItems')}</p>;
  return (
    <ul className={styles.singles}>
      {[...items]
        .sort((a, b) => a.delta - b.delta)
        .map(({ item, delta, sure }) => (
          <li key={item.id}>
            <Made item={item} />
            <Delta value={delta} sure={sure} />
          </li>
        ))}
    </ul>
  );
}
