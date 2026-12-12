'use client';

import { Chip, Tabs } from '@/components/charte';

/** Partie interactive de la page de contrôle (onglets et puces). */
export function InteractivePreview({ locale }: { locale: string }) {
  const fr = locale === 'fr';
  return (
    <>
      <Tabs
        label={fr ? 'Sections du profil' : 'Profile sections'}
        items={
          fr
            ? [
                { id: 'games', label: 'Parties' },
                { id: 'analysis', label: 'Analyse' },
                { id: 'stats', label: 'Stats' },
                { id: 'lp', label: 'LP' },
              ]
            : [
                { id: 'games', label: 'Games' },
                { id: 'analysis', label: 'Analysis' },
                { id: 'stats', label: 'Stats' },
                { id: 'lp', label: 'LP' },
              ]
        }
      />
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-3)' }}>
        <Chip defaultPressed>{fr ? 'Émeraude+' : 'Emerald+'}</Chip>
        <Chip>EUW</Chip>
        <Chip>{fr ? 'Classé solo' : 'Ranked solo'}</Chip>
      </div>
    </>
  );
}
