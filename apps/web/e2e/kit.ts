import { expect, test as base, type Locator, type Page } from '@playwright/test';

/** Joueurs inventés de la fausse base (packages/players/src/dev). */
export const PLAYER = { path: '/players/euw/Papier%20Carbone-EUW', id: 'Papier Carbone#EUW' };
export const onFakePlayers = !process.env.BASE_URL;

/** Les pages du site, une par sorte. */
export const PAGES = [
  '/',
  '/meta',
  '/meta/jax-bodyguard',
  '/have',
  '/have?c=TearOfTheGoddess,BFSword&e=Hitmaker19_Emblem',
  '/players',
  ...(onFakePlayers ? [PLAYER.path, '/players/compare?a=Papier%20Carbone%23EUW&b=%C3%89lodie%20du%2013%23EUW'] : []),
  '/stats',
  '/stats/items',
  '/stats/traits',
  '/stats/augments',
  '/stats/champions/jax',
  '/stats/items/spear-of-shojin',
  '/stats/traits/jazz',
  '/patch',
  '/patch/19.3',
  '/tools',
  '/tools/planner',
  '/tools/planner?b=Jax19.10.2.SpearOfShojin,Nasus19.3.1,Vi19.9.1,Leona19.2.2',
  '/tools/items',
  '/tools/reroll',
  '/tools/openings',
  '/about',
];

/** Tout test échoue si la page écrit une erreur ou parle à un autre hôte que le site. */
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ context, baseURL }, use) => {
      const problems: string[] = [];
      const host = new URL(baseURL!).host;
      context.on('console', (message) => {
        // Le navigateur écrit lui-même qu'une adresse inconnue répond 404 : c'est voulu.
        if (message.type() === 'error' && !/status of 404/.test(message.text())) problems.push(message.text());
      });
      context.on('weberror', (error) => problems.push(String(error.error())));
      context.on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol.startsWith('http') && url.host !== host) problems.push(`autre hôte : ${url.host}`);
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** Ouvre une page et attend qu'elle réponde aux gestes : React a pris la main sur l'en-tête, et le réseau se calme. */
export async function open(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForFunction(() => Object.keys(document.querySelector('header button') ?? {}).some((key) => key.startsWith('__react')));
  // Sans insister : le navigateur rafraîchit en arrière-plan les pages à durée limitée, et Playwright ne voit pas la
  // fin de ces requêtes-là.
  await page.waitForLoadState('networkidle', { timeout: 1500 }).catch(() => {});
  return response!;
}

export const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);

export async function center(target: Locator): Promise<[number, number]> {
  const box = (await target.boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2];
}

export { expect };
