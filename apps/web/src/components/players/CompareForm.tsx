'use client';

import { useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { getPathname } from '@/i18n/navigation';
import { useGo } from '@/i18n/use-go';
import type { RiotId } from '@/lib/players/address';
import styles from './CompareForm.module.css';
import { PlayerField, usePlayerField } from './PlayerField';

const slug = ({ name, tag }: RiotId) => `${name}-${tag}`;

/** Deux champs « Nom#TAG ». Sans JavaScript, le formulaire mène à la même adresse. `main` : l'action de la page. */
export function CompareForm({ a, b, main = false }: { a: string; b: string; main?: boolean }) {
  const t = useTranslations('compare');
  const { go, marker } = useGo();
  const locale = useLocale();
  const problemId = useId();
  const [problem, setProblem] = useState(false);
  const first = usePlayerField(a);
  const second = usePlayerField(b);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const [one, two] = [first.target(), second.target()];
    if (one && two) return go({ pathname: '/players/compare', query: { a: slug(one), b: slug(two) } });
    setProblem(true);
    event.currentTarget.querySelectorAll('input')[one ? 1 : 0].focus();
  };

  return (
    <form
      action={getPathname({ href: '/players/compare', locale })}
      className={styles.form}
      onSubmit={submit}
      onChange={() => setProblem(false)}
    >
      <PlayerField field={first} name="a" label={t('first')} problem={problem ? problemId : undefined} onPick={first.fill} />
      <PlayerField field={second} name="b" label={t('second')} problem={problem ? problemId : undefined} onPick={second.fill} />
      <button type="submit" className={main ? `${controls.button} ${controls.primary}` : controls.button}>
        {t('submit')}
      </button>
      <p id={problemId} role="alert" className={styles.problem}>
        {problem ? t('problem') : null}
      </p>
      {marker}
    </form>
  );
}
