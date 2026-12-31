'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import { Fold } from '@/components/ui/Fold';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { Encounter, OpeningsData, Sign } from '@/lib/openings';
import { remember } from '@/lib/remember';
import { isWide } from '@/lib/screen';
import styles from './Encounters.module.css';
import { RankMark } from './RankMark';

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
 * une autre mène à la page du site qui aide à la jouer. Téléphone : quatre lignes qui citent tous les noms, puis s'ouvrent.
 */
export function Encounters({ data, chosen, onChoose }: { data: OpeningsData; chosen: string | null; onChoose: (id: string | null) => void }) {
  const t = useTranslations('openings');
  const n = numbers(useLocale());

  /** Au téléphone les augments sont plus bas : on y va, puisque c'est là que la rencontre change quelque chose. */
  const choose = (id: string) => {
    onChoose(chosen === id ? null : id);
    if (chosen !== id && !isWide()) document.getElementById('augments')?.scrollIntoView();
  };

  const line = (e: Encounter) => (
    <>
      {e.host ? <Portrait unit={e.host} named={false} tip={false} /> : <SignTile sign={e.sign!} />}
      <strong>{e.name}</strong>
      <span className={styles.odds}>
        {e.forced?.map((rank, i) => (
          <RankMark key={i} rank={rank} />
        ))}
        <b>{n.percent(e.chance)}</b>
      </span>
      <span className={styles.text}>
        {e.text}
        {e.id === 'CheaperLevels' ? ` ${t('cheaper', data.cheaper)}` : null}
        {e.next ? <span className={styles.cue}> {t(`next.${e.next.key}`)}</span> : null}
      </span>
    </>
  );

  return (
    <div id="rencontres" className={styles.encounters}>
      <div className={styles.families}>
        {data.families.map(({ key, chance, encounters }) => {
          const share = t('familyChance', { share: n.percent(chance) });
          const hint = key === 'augments' ? t('pickHint') : null;
          return (
            <Fold
              key={key}
              title={t(`families.${key}`)}
              aside={share}
              summary={t.rich('familySummary', {
                share,
                list: encounters.map((e) => e.name).join(', '),
                names: (list) => <span className={styles.names}>{list}</span>,
              })}
            >
              {hint ? <p className={styles.hint}>{hint}</p> : null}
              <ul>
                {encounters.map((e) => (
                  <li key={e.id} data-encounter={e.id}>
                    {e.forced ? (
                      <button type="button" className={styles.row} aria-pressed={chosen === e.id} onClick={() => choose(e.id)}>
                        {line(e)}
                      </button>
                    ) : e.next ? (
                      <Link href={e.next.href} className={styles.row} onClick={() => e.next!.filter && remember(...e.next!.filter)}>
                        {line(e)}
                      </Link>
                    ) : (
                      <div className={styles.row}>{line(e)}</div>
                    )}
                  </li>
                ))}
              </ul>
            </Fold>
          );
        })}
      </div>
    </div>
  );
}
