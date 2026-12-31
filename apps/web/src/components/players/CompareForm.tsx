'use client';

import { useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { getPathname } from '@/i18n/navigation';
import { useGo } from '@/i18n/use-go';
import type { RiotId } from '@/lib/players/address';
import styles from './CompareForm.module.css';
import { PlayerField, usePlayerField, type Problem } from './PlayerField';

const slug = ({ name, tag }: RiotId) => `${name}-${tag}`;

/** Deux champs « Nom#TAG ». Sans JavaScript, le formulaire mène à la même adresse. `main` : l'action de la page, sur une ligne. */
export function CompareForm({ a, b, main = false }: { a: string; b: string; main?: boolean }) {
  const t = useTranslations('compare');
  const tp = useTranslations('playersPage');
  const { go, marker } = useGo();
  const locale = useLocale();
  const problemId = useId();
  const [problem, setProblem] = useState<Problem | null>(null);
  const first = usePlayerField(a);
  const second = usePlayerField(b);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const inputs = event.currentTarget.querySelectorAll('input');
    const [one, two] = await Promise.all([first.target(), second.target()]);
    if (typeof one === 'object' && typeof two === 'object') return go({ pathname: '/players/compare', query: { a: slug(one), b: slug(two) } });
    setProblem(one === 'down' || two === 'down' ? 'down' : 'none');
    inputs[typeof one === 'object' ? 1 : 0].focus();
  };

  return (
    <form
      action={getPathname({ href: '/players/compare', locale })}
      className={styles.form}
      data-line={main || undefined}
      onSubmit={submit}
      onChange={() => setProblem(null)}
    >
      <PlayerField field={first} name="a" label={t('first')} problem={problem ? problemId : undefined} onPick={first.fill} />
      <PlayerField field={second} name="b" label={t('second')} problem={problem ? problemId : undefined} onPick={second.fill} />
      <button type="submit" className={main ? `${controls.button} ${controls.primary}` : controls.button}>
        {t('submit')}
      </button>
      <p id={problemId} role="alert" className={styles.problem}>
        {problem === 'none' ? t('problem') : problem ? tp('down') : null}
      </p>
      {marker}
    </form>
  );
}
