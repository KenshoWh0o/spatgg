import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/** Liens et redirections qui ajoutent /en tout seuls quand il le faut. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
