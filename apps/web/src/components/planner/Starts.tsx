'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg } from '@/components/stage/Avg';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import controls from '@/components/ui/controls.module.css';
import { readBoard, type PlannerData } from '@/lib/planner';
import type { Plan } from './use-plan';
import styles from './Starts.module.css';

/** Compos proposées comme point de départ. */
const SHOWN = 8;
/** Champions montrés pour reconnaître le dernier plateau. */
const GLIMPSE = 5;

/** Plateau vide : partir d'une compo qui marche. */
export function StartComps({ plan, data }: { plan: Plan; data: PlannerData }) {
  const t = useTranslations('planner');
  return (
    <section aria-labelledby="depart">
      <h2 id="depart">{t('startTitle')}</h2>
      <Lines>
        {data.comps.slice(0, SHOWN).map((comp) => (
          <Line
            key={comp.id}
            icon={<Portrait unit={plan.index.units.get(comp.carry)!} named={false} tip={false} />}
            name={
              <button type="button" className={styles.comp} onClick={() => plan.open(comp.start)}>
                <span>
                  <b>{comp.lead}</b> {comp.trait}
                </span>
              </button>
            }
            value={<Avg value={comp.avg} />}
          />
        ))}
      </Lines>
    </section>
  );
}

/** Reprendre le dernier plateau rempli ici, si l'appareil en a gardé un. */
export function Resume({ plan }: { plan: Plan }) {
  const t = useTranslations('planner');
  const { last, index } = plan;
  const units = last ? readBoard(last, index).filter((unit) => unit !== null) : [];
  if (!last || !units.length) return null;
  return (
    <button type="button" className={`${controls.button} ${styles.last}`} onClick={() => plan.open(last)}>
      {t('resume')}
      <span>
        {units.slice(0, GLIMPSE).map((unit, i) => (
          <Portrait key={i} unit={index.units.get(unit.id)!} size="xs" named={false} tip={false} />
        ))}
      </span>
    </button>
  );
}

/** Coller un code d'équipe du jeu. Le coller n'importe où dans la page marche aussi (Planner). */
export function StartCode({ plan }: { plan: Plan }) {
  const t = useTranslations('planner');
  const [wrong, setWrong] = useState<'bad' | 'set' | null>(null);
  return (
    <form
      className={styles.code}
      onSubmit={(event) => {
        event.preventDefault();
        setWrong(plan.openCode(String(new FormData(event.currentTarget).get('code') ?? '')));
      }}
    >
      <label htmlFor="code-equipe">{t('codeLabel')}</label>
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
      <p id="code-erreur" role="alert">
        {wrong ? t(`codeError.${wrong}`) : null}
      </p>
    </form>
  );
}
