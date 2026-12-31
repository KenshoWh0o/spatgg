'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { ItemIcon } from '@/components/stage/ItemIcon';
import type { CarrierView, CompSheet } from '@/lib/comp-sheet';
import { numbers } from '@/lib/format';
import styles from './ComponentsPart.module.css';
import { shownItems, useItemsView } from './ItemsPart';
import { useLight, useSwitch } from './Light';
import sheet from './Sheet.module.css';

type Component = CompSheet['components'][number];

/** Ce que la compo demande au carrousel, du plus au moins utile. En toucher un éclaire et nomme les objets qu'il fait. */
export function ComponentsPart({ components, carriers }: { components: Component[]; carriers: CarrierView[] }) {
  const t = useTranslations('comp');
  const format = useFormatter();
  const { on } = useLight();
  const [view] = useItemsView();
  const part = on?.kind === 'part' ? components.find((x) => x.item.id === on.key)?.item : undefined;
  const made = part
    ? [...new Set(carriers.flatMap((c) => shownItems(c, view)).filter((item) => item.from?.includes(part.id)).map((item) => item.name))]
    : [];
  return (
    <section aria-labelledby="composants" data-part="components" className={styles.part}>
      <div className={sheet.head}>
        <h2 id="composants">{t('componentsTitle')}</h2>
        <p className={sheet.hint}>{t('componentsHint')}</p>
      </div>
      <ol className={styles.list}>
        {components.map((x) => (
          <li key={x.item.id}>
            <Switch part={x} />
          </li>
        ))}
      </ol>
      <p className={`${sheet.hint} ${styles.fact}`} aria-live="polite">
        {!part ? (
          <>
            <span className={styles.mouse}>{t('lightHover')}</span>
            <span className={styles.finger}>{t('lightTap')}</span>
          </>
        ) : made.length ? (
          t('makes', { part: part.name, items: format.list(made, { type: 'unit' }) })
        ) : (
          t('makesNone', { part: part.name })
        )}
      </p>
    </section>
  );
}

function Switch({ part: { item, perBoard } }: { part: Component }) {
  const n = numbers(useLocale());
  return (
    <button type="button" className={styles.switch} {...useSwitch({ kind: 'part', key: item.id })}>
      <ItemIcon item={item} size="lg" tip={false} />
      <span>{n.short(perBoard)}</span>
    </button>
  );
}
