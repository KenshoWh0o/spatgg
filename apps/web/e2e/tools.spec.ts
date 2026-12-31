import { devices, type Page } from '@playwright/test';
import { expect, open, test } from './kit';

const TOOLS = [
  ['Recettes', '/tools/items'],
  ['Reroll', '/tools/reroll'],
  ['Rencontres', '/tools/openings'],
  ['Déblocages', '/tools/unlocks'],
  ['Planificateur', '/tools/planner'],
] as const;
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Les outils' }).filter({ visible: true }).getByRole('link', { name, exact: true });
const { defaultBrowserType: _browser, ...phone } = devices['iPhone 13'];

for (const [device, use] of [['ordinateur', { viewport: { width: 1440, height: 900 } }], ['téléphone', phone]] as const) {
  test.describe(device, () => {
    test.use(use);

    test('cinq onglets, le même en-tête : rien ne bouge quand on passe d’un outil à l’autre', async ({ page }) => {
      await open(page, '/tools/items');
      const places: unknown[] = [];
      const fields: unknown[] = [];
      for (const [name, path] of TOOLS) {
        await tab(page, name).click();
        await page.waitForURL(`**${path}`);
        await expect(tab(page, name)).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(new RegExp(`^Outils, ${name}$`, 'i'));
        const boxes = await Promise.all(TOOLS.map(([other]) => tab(page, other).boundingBox()));
        places.push(boxes.map((box) => [Math.round(box!.x), Math.round(box!.y)]));
        const field = page.getByRole('main').getByRole('searchbox').filter({ visible: true }).first();
        if (await field.count()) fields.push(await field.boundingBox());
      }
      expect(places).toEqual(places.map(() => places[0]));
      expect(fields).toEqual(fields.map(() => fields[0]));
      expect(fields).toHaveLength(device === 'ordinateur' ? 3 : 0);
    });

    test('les cinq onglets se lisent sans défiler, de 360 à 1440 px, dans les deux langues', async ({ page }) => {
      for (const path of ['/tools/planner', '/en/tools/planner']) {
        await open(page, path);
        for (const width of [360, 390, 1000, 1240, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          const cut = await page
            .locator('main nav')
            .filter({ visible: true })
            .evaluate((nav) => [nav.scrollWidth - nav.clientWidth, ...[...nav.children].map((link) => link.scrollWidth - link.clientWidth)].filter((extra) => extra > 0));
          expect(cut, `${path}, ${width} px`).toEqual([]);
        }
      }
    });
  });
}

test('les anciennes adresses mènent au bon outil, y compris l’ancre des déblocages', async ({ page }) => {
  for (const [from, to] of [
    ['/tools', '/tools/items'],
    ['/tools?i=BFSword', '/tools/items?i=BFSword'],
    ['/stats/unlocks', '/tools/unlocks'],
    ['/tools/encounters', '/tools/openings'],
    ['/tools/openings#debloquer', '/tools/unlocks'],
    ['/en/tools/openings#debloquer', '/en/tools/unlocks'],
  ]) {
    // D'une page vide, comme par un vieux lien : entre deux adresses qui ne diffèrent que par l'ancre, rien ne se recharge.
    await page.goto('about:blank');
    await page.goto(from);
    await expect.poll(() => page.url().replace(/^https?:\/\/[^/]+/, ''), { message: from }).toBe(to);
  }
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Unlocks');
});
