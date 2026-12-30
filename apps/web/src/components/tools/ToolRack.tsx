import type { CSSProperties, ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { MiniBoard } from '@/components/comp/HexBoard';
import { RankMark } from '@/components/openings/RankMark';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { AUGMENT_TIERS, ROUNDS } from '@/lib/openings';
import type { ToolsData } from '@/lib/tools-data';
import styles from './ToolRack.module.css';

function Unit({ href, name, text, hint, className, children }: { href: string; name: string; text: string; hint: string; className?: string; children: ReactNode }) {
  return (
    <li className={className ? `${styles.unit} ${className}` : styles.unit}>
      <Link href={href} className={styles.name}>
        <h2>{name}</h2>
        <p>{text}</p>
      </Link>
      <div className={styles.live}>
        <p>{hint}</p>
        {children}
      </div>
    </li>
  );
}

/** Les outils, rangés comme des machines dans une baie de scène : le nom à gauche, ses commandes déjà en marche à droite. */
export function ToolRack({ data }: { data: ToolsData }) {
  const t = useTranslations('toolsPage');
  const th = useTranslations('home.tools');
  const n = numbers(useLocale());
  const unit = (key: 'planner' | 'items' | 'reroll' | 'openings') => ({ href: `/tools/${key}`, name: th(`${key}.name`), text: th(`${key}.text`) });

  return (
    <ul className={styles.rack}>
      <Unit {...unit('planner')} hint={t('planner')}>
        <ul className={styles.boards}>
          {data.boards.map((board) => (
            <li key={board.id}>
              <Link href={board.href} prefetch={false}>
                <MiniBoard units={board.units} />
                <span className={styles.comp}>
                  <TierMark tier={board.tier} size="sm" />
                  <span>
                    {board.lead} {board.trait}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Unit>

      <Unit {...unit('items')} hint={t('items')}>
        <ul className={styles.keys}>
          {data.components.map(({ item, short, href }) => (
            <li key={item.id}>
              <Link href={href} prefetch={false} data-tip={`item:${item.id}`}>
                <ItemIcon item={item} size="lg" named={false} tip={false} />
                <span aria-hidden="true">{short}</span>
                <span className="sr-only">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Unit>

      <Unit {...unit('reroll')} hint={t('reroll', data.start)}>
        <ul className={styles.thirds}>
          {data.thirds.map(({ unit: champion, href, chance }) => (
            <li key={champion.id}>
              <Link href={href} prefetch={false} style={{ '--h': chance } as CSSProperties}>
                <Portrait unit={champion} size="md" stars={3} named={false} tip={false} />
                <span>{champion.name}</span>
                <b>{n.percent(chance)}</b>
              </Link>
            </li>
          ))}
        </ul>
      </Unit>

      <Unit {...unit('openings')} hint={t('openings')}>
        <div className={styles.opening}>
          <Link href="/tools/openings#augments" className={styles.reels}>
            {data.reels.map((column, i) => (
              <span key={ROUNDS[i]} className={styles.reel}>
                <span>{ROUNDS[i]}</span>
                {AUGMENT_TIERS.map((rank) => (
                  <span key={rank} data-rank={rank} style={{ '--h': column[rank] } as CSSProperties}>
                    <RankMark rank={rank} /> {n.percent(column[rank])}
                  </span>
                ))}
              </span>
            ))}
          </Link>
          <Link href="/tools/openings#rencontres" className={styles.count}>
            {t.rich('encounters', { count: data.counts.encounters, b: (text) => <b>{text}</b> })}
          </Link>
          <Link href="/tools/openings#debloquer" className={styles.count}>
            {t.rich('unlocks', { count: data.counts.unlocks, b: (text) => <b>{text}</b> })}
          </Link>
        </div>
      </Unit>

      {/* La barre du bas n'a que cinq onglets : sur téléphone, le patch se trouve ici. */}
      <Unit
        className={styles.phone}
        href="/patch"
        name={t('patchName', { patch: data.patch.version })}
        text={t('patchText', { count: data.patch.changes })}
        hint={t('patch')}
      >
        <ul className={styles.faces}>
          {data.patch.faces.map((face) => (
            <li key={face.id}>
              <Portrait unit={face} size="lg" />
            </li>
          ))}
        </ul>
      </Unit>
    </ul>
  );
}
