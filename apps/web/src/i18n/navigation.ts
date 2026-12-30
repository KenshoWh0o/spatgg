import { navigation } from './base';

/** Liens et redirections qui ajoutent /en tout seuls quand il le faut. */
export const { redirect, usePathname, useRouter, getPathname } = navigation;
export { Link } from './Link';
