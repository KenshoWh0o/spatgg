import type { ReactNode } from 'react';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import type { CompBrief } from '@/lib/tools';

/** Les compos dont parle un outil : le champion qui les porte, leur nom, leur tier, et le chiffre qui compte ici. */
export const ToolComps = ({ rows, comps }: { rows: { id: string; value: ReactNode }[]; comps: Record<string, CompBrief> }) => (
  <Lines>
    {rows.map(({ id, value }) => (
      <Line
        key={id}
        icon={<Portrait unit={comps[id].unit} named={false} tip={false} />}
        name={
          <Link href={`/meta/${id}`} prefetch={false}>
            {comps[id].lead} {comps[id].trait}
          </Link>
        }
        mark={<TierMark tier={comps[id].tier} />}
        value={value}
      />
    ))}
  </Lines>
);
