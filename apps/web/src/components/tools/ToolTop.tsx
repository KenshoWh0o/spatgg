'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { SearchHead, type SearchField } from '@/components/search/SearchHead';
import type { ToolKey } from '@/lib/tools';
import { ToolTabs } from './ToolTabs';
import styles from './ToolTop.module.css';

/**
 * Le haut des cinq outils : même en-tête, mêmes onglets au même endroit, puis les commandes de l'outil (`children`).
 * `note` : ce qu'il faut savoir avant de s'en servir ; `short` : ce que le téléphone en montre.
 */
export function ToolTop({
  current,
  note,
  short,
  field,
  children,
}: {
  current: ToolKey;
  note: string;
  short: string;
  field?: SearchField;
  children?: ReactNode;
}) {
  const t = useTranslations('tools');
  return (
    <>
      <SearchHead
        title={
          <>
            {t('title')}
            <span className="sr-only">, {t(`${current}.name`)}</span>
          </>
        }
        note={note}
        short={short}
        field={field}
      />
      <div className={styles.bar}>
        <ToolTabs current={current} />
        {children}
      </div>
    </>
  );
}
