import { useLocale, useTranslations } from 'next-intl';
import { Delta } from '@/components/stage/Avg';
import { numbers } from '@/lib/format';
import type { HaveData, RowUse } from '@/lib/have';
import { isSure } from '@/lib/trend';
import styles from './RowHand.module.css';

/**
 * Ce qu'une compo fait de ce qu'on a en main : quoi mettre sur qui, ce qui manque, puis ce que les emblèmes changent (le
 * palier atteint, l'écart de place mesuré, et le nombre de plateaux derrière ce chiffre).
 */
export function RowHand({ use, data }: { use: RowUse; data: HaveData }) {
  const t = useTranslations('metaPage.hand');
  const n = numbers(useLocale());
  const { effect } = use;
  return (
    <>
      {use.holders.map(({ holder, items }) => (
        <span key={holder} className={styles.holder}>
          {items.map(({ item, state, missing }, i) => (
            <span key={`${item}-${i}`} className={styles.item} data-state={state} data-tip={`item:${item}`}>
              <img src={data.items[item].icon} alt={data.items[item].name} width={64} height={64} loading="lazy" decoding="async" />
              {missing ? (
                <>
                  <span className="sr-only">{t('needs', { name: data.items[missing].short! })}</span>
                  <img src={data.items[missing].icon} alt="" width={64} height={64} loading="lazy" decoding="async" className={styles.missing} />
                </>
              ) : null}
            </span>
          ))}{' '}
          <span className="sr-only">{t('on')} </span>
          <span className={styles.who}>{data.units[holder].name}</span>{' '}
        </span>
      ))}
      {effect ? (
        <span className={styles.effect}>
          <span>
            {effect.reached
              .map(({ trait, from, count }) => t(`steps.${!count ? 'idle' : !from ? 'opens' : count > from ? 'raises' : 'keeps'}`, { trait: data.traits[trait].name, from, to: count }))
              .join(', ')}
          </span>{' '}
          <span>
            {t.rich('effect', { gap: () => <Delta value={effect.delta} sure={isSure(effect.delta, effect.n)} />, n: effect.n, count: n.count(effect.n) })}
            {effect.basis === 'parts' ? (
              <>
                , <span data-tip={`text:${t('guessTip')}`}>{t('guess')}</span>
              </>
            ) : null}
          </span>
        </span>
      ) : null}
    </>
  );
}
