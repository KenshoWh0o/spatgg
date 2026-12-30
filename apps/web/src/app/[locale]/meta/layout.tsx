import { getLocale } from 'next-intl/server';
import { CompList } from '@/components/meta/CompList';
import { MetaShell } from '@/components/meta/MetaShell';
import { compRows } from '@/lib/comp-rows';
import { statsVisible } from '@/lib/comps';

export default async function MetaLayout({ children }: LayoutProps<'/[locale]/meta'>) {
  if (!statsVisible) return children;
  const { rows, units } = compRows(await getLocale());
  return <MetaShell list={<CompList rows={rows} units={units} />}>{children}</MetaShell>;
}
