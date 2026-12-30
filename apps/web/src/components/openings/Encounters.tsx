'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { Encounter, OpeningsData, Sign } from '@/lib/openings';
import { remember } from '@/lib/remember';
import { RankMark } from './RankMark';
import styles from './Encounters.module.css';

function SignTile({ sign }: { sign: Sign }) {
  return (
    <span className={styles.sign} data-cost={'cost' in sign ? sign.cost : undefined} aria-hidden="true">
      {'cost' in sign ? sign.cost : 'icon' in sign ? <Icon name={sign.icon} /> : null}
      {'image' in sign ? <img src={sign.image} alt="" width={96} height={96} loading="lazy" decoding="async" /> : null}
      {'rank' in sign ? <RankMark rank={sign.rank} /> : null}
    </span>
  );
}

/**
 * Les 25 rencontres, par ce qu'elles changent. Celle qui impose un rang d'augment s'applique aux trois augments ;
 * une autre mène à la page du site qui aide à la jouer.
 */
export function Encounters({ data, chosen, onChoose }: { data: OpeningsData; chosen: string | null; onChoose: (id: string | null) => void }) {
  const t = useTranslations('openings');
  const n = numbers(useLocale());

  /** Les augments sont plus bas sur téléphone : on y va, puisque c'est là que la rencontre change quelque chose. */
  const choose = (id: string) => {
    onChoose(chosen === id ? null : id);
    const panel = document.getElementById('augments');
    if (chosen !== id && panel && panel.getBoundingClientRect().top > window.innerHeight) panel.scrollIntoView();
  };

  const line = (e: Encounter, cue?: string) => (
    <>
      {e.host ? <Portrait unit={e.host} named={false} tip={false} /> : <SignTile sign={e.sign!} />}
      <span className={styles.text}>
        <strong>{e.name}</strong>
        <span>{e.text}</span>
        {e.id === 'CheaperLevels' ? <span>{t('cheaper', data.cheaper)}</span> : null}
        {cue ? <span className={styles.cue}>{cue}</span> : null}
      </span>
      <span className={styles.side}>
        <b>{n.percent(e.chance)}</b>
        {e.forced ? (
          <span>
            {e.forced.map((rank, i) => (
              <RankMark key={i} rank={rank} />
            ))}
          </span>
        ) : null}
      </span>
    </>
  );

  return (
    <section id="rencontres" className={styles.encounters} aria-labelledby="rencontres-titre">
      <h2 id="rencontres-titre">{t('encountersTitle')}</h2>
      <p>{t('encountersText')}</p>
      <div className={styles.families}>
        {data.families.map((family) => (
          <section key={family.key} aria-labelledby={`famille-${family.key}`}>
            <h3 id={`famille-${family.key}`}>
              {t(`families.${family.key}`)} <span>{t('familyChance', { share: n.percent(family.chance) })}</span>
            </h3>
            <ul>
              {family.encounters.map((e) => (
                <li key={e.id}>
                  {e.forced ? (
                    <button type="button" className={styles.row} aria-pressed={chosen === e.id} onClick={() => choose(e.id)}>
                      {line(e)}
                    </button>
                  ) : e.next ? (
                    <Link href={e.next.href} className={styles.row} onClick={() => e.next!.filter && remember(...e.next!.filter)}>
                      {line(e, t(`next.${e.next.key}`))}
                    </Link>
                  ) : (
                    <div className={styles.row}>{line(e)}</div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
