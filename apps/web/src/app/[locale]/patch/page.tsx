import { patches } from '@/lib/changes';
import { PatchPage, patchMetadata } from '@/components/patch/PatchPage';

export const generateMetadata = () => patchMetadata(patches.current.to);

/** /patch : toujours le patch en cours. */
export default function Page() {
  return <PatchPage version={patches.current.to} />;
}
