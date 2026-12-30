'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import controls from '@/components/ui/controls.module.css';
import { readBoard, type PlannerData, type PlannerIndex } from '@/lib/planner';
import styles from './Starts.module.css';

/** Compos proposées comme point de départ. */
const SHOWN = 8;
/** Champions montrés pour reconnaître le dernier plateau. */
const GLIMPSE = 5;

/** Plateau vide : reprendre le dernier, partir d'une compo qui marche, ou coller un code du jeu. */
export function Starts({
  data,
  index,
  last,
  onOpen,
  onCode,
}: {
  data: PlannerData;
  index: PlannerIndex;
  last: string | null;
  onOpen: (written: string) => void;
  onCode: (code: string) => 'bad' | 'set' | null;
}) {
  const t = useTranslations('planner');
  const [wrong, setWrong] = useState<'bad' | 'set' | null>(null);
  const before = last ? readBoard(last, index).filter((unit) => unit !== null) : [];
  return (
    <div className={styles.starts}>
      {last && before.length ? (
        <button type="button" className={`${controls.button} ${styles.last}`} onClick={() => onOpen(last)}>
          <Icon name="undo" small />
          {t('resume')}
          <span className={styles.glimpse}>
            {before.slice(0, GLIMPSE).map((unit, i) => (
              <Portrait key={i} unit={index.units.get(unit.id)!} size="xs" named={false} tip={false} />
            ))}
          </span>
        </button>
      ) : null}
      <section className={styles.comps} aria-labelledby="depart">
        <h2 id="depart">{t('startTitle')}</h2>
        <ul>
          {data.comps.slice(0, SHOWN).map((comp) => (
            <li key={comp.id}>
              <button type="button" className={styles.comp} onClick={() => onOpen(comp.start)}>
                <TierMark tier={comp.tier} size="sm" />
                <Portrait unit={index.units.get(comp.carry)!} size="sm" named={false} tip={false} />
                <span className={styles.name}>
                  {comp.lead} <span>{comp.trait}</span>
                </span>
                <Avg value={comp.avg} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      <form
        className={styles.code}
        onSubmit={(event) => {
          event.preventDefault();
          setWrong(onCode(String(new FormData(event.currentTarget).get('code') ?? '')));
        }}
      >
        <label htmlFor="code-equipe">{t('codeLabel')}</label>
        <span className={styles.paste}>
          <span className={controls.field}>
            <Icon name="copy" small />
            <input
              id="code-equipe"
              name="code"
              type="text"
              placeholder="02…TFTSet19"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-invalid={wrong ? true : undefined}
              aria-describedby={wrong ? 'code-erreur' : undefined}
              onChange={() => setWrong(null)}
            />
          </span>
          <button type="submit" className={controls.button}>
            {t('codeOpen')}
          </button>
        </span>
        <p id="code-erreur" role="alert" className={styles.error}>
          {wrong ? t(`codeError.${wrong}`) : null}
        </p>
      </form>
    </div>
  );
}
