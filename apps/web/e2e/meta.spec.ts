import { expect, test, type Page } from '@playwright/test';
import { lowRows, showLowTiers } from './meta-low';
import { unitNameReport } from './unit-names';

/** Méta : filtre de style, tri par colonne, tiers bas, recherche et code d'équipe. */

const visibleRows = (page: Page) => page.locator('main li[data-style]:visible');

/** Scripts de la page retenus 2 s : on agit avant qu'elle soit interactive (téléphone lent, visiteur rapide). */
const holdScripts = (page: Page) =>
  page.route('**/_next/static/chunks/*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });

/** Texte d'une ligne, noms des portraits compris (les unités ne sont écrites que dans leur texte alternatif). */
const rowTexts = (page: Page) =>
  visibleRows(page).evaluateAll((items) =>
    items.map((item) => `${item.textContent} ${[...item.querySelectorAll('img')].map((img) => img.alt).join(' ')}`),
  );

test.describe('méta', () => {
  test('la phrase de portée dit sur quel patch portent les chiffres, en français et en anglais', async ({ page }) => {
    await page.goto('/meta');
    await expect(page.getByRole('main').getByText(/^Patch 19\.1\s?: .+ parties classées sur EUW/)).toBeVisible();
    await page.goto('/en/meta');
    await expect(page.getByRole('main').getByText(/^Patch 19\.1: .+ ranked games on EUW/)).toBeVisible();
  });

  test('le filtre Reroll ne garde que les compos reroll', async ({ page }) => {
    await page.goto('/meta');
    const rows = page.locator('main li[data-style]');
    expect(await rows.count()).toBeGreaterThan(0);

    await page.getByRole('radio', { name: /Reroll/ }).check();
    for (const row of await visibleRows(page).all()) {
      await expect(row).toHaveAttribute('data-style', 'reroll');
    }
    expect(await page.locator('main li[data-style="reroll"]').count()).toBeGreaterThan(0);

    const rerollVisible = await visibleRows(page).count();
    await page.getByRole('radio', { name: /Toutes/ }).check();
    expect(await visibleRows(page).count()).toBeGreaterThan(rerollVisible);
  });

  test('les tiers C, D et les compos rares ne sont pas dans la page au départ : ils arrivent au clic', async ({ page }) => {
    await page.goto('/meta');
    await expect(page.locator('main li[data-style][data-tier="S"]').first()).toBeVisible();
    await expect(lowRows(page)).toHaveCount(0);
    await showLowTiers(page);
    await expect(page.locator('main li[data-style][data-tier="D"]').first()).toBeVisible();
    await expect(page.locator('main li[data-style][data-tier="rare"]').first()).toBeVisible();
    // « Masquer » les cache sans les retirer : les afficher de nouveau ne recharge rien.
    await page.getByRole('checkbox', { name: 'Masquer les tiers C, D et les compos peu jouées' }).uncheck();
    await expect(lowRows(page).first()).toBeHidden();
    expect(await lowRows(page).count()).toBeGreaterThan(0);
  });

  test('le HTML de départ ne contient que les tiers S, A et B, et pèse moins de 800 Ko', async ({ request }) => {
    for (const path of ['/meta', '/en/meta']) {
      const response = await request.get(path);
      const html = await response.text();
      // Sur échec, seule la première ligne fautive est citée (pas toute la page).
      expect(/<li[^>]*data-tier="S"/.test(html), path).toBe(true);
      expect(html.match(/<li[^>]*data-tier="(C|D|rare)"[^>]*>/)?.[0] ?? null, path).toBeNull();
      // Budget : la page pesait 3,1 Mo quand elle envoyait ses 116 compos d'un coup (audit du 18 décembre 2026).
      expect((await response.body()).length, path).toBeLessThan(800_000);
    }
  });

  test('les compos chargées au clic marchent comme les autres : lien vers la fiche, copie du code', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/meta');
    await showLowTiers(page);
    const row = page
      .locator('main li[data-style][data-tier="D"]')
      .filter({ has: page.locator('button:not([aria-disabled])') })
      .first();
    await row.getByRole('button', { name: "Copier le code d'équipe" }).click();
    await expect(row.getByRole('status')).toHaveText('Code copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
    const link = row.getByRole('link').first();
    const href = (await link.getAttribute('href')) ?? '';
    expect(href).toMatch(/^\/meta\/[a-z0-9_-]+$/);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('en anglais, les compos chargées au clic sont en anglais', async ({ page }) => {
    await page.goto('/en/meta');
    await showLowTiers(page, /Show the \d+ tier C, D and rare comps/);
    await expect(page.getByRole('heading', { name: 'Rarely played' })).toBeVisible();
    const hrefs = await lowRows(page)
      .locator('a[href]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toMatch(/^\/en\/meta\/[a-z0-9_-]+$/);
    await expect(lowRows(page).first()).toContainText(/(Level|Reroll) .*, (high|medium|low) contest/);
  });

  test('pendant le chargement, la page dit que les compos arrivent', async ({ page }) => {
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/meta-rows/**', async (route) => {
      await released;
      await route.continue();
    });
    await page.goto('/meta');
    await page.getByRole('checkbox', { name: /Afficher les \d+ compos des tiers C, D/ }).check();
    const loading = page
      .getByRole('main')
      .getByRole('status')
      .filter({ hasText: 'Chargement des compos des tiers C, D et peu jouées…' });
    await expect(loading).toBeVisible();
    release();
    await expect(lowRows(page).first()).toBeVisible();
    await expect(loading).toHaveCount(0);
  });

  test('si ces compos ne se chargent pas, la page le dit et propose de réessayer', async ({ page }) => {
    await page.route('**/api/meta-rows/**', (route) => route.abort());
    await page.goto('/meta');
    await page.getByRole('checkbox', { name: /Afficher les \d+ compos des tiers C, D/ }).check();
    const alert = page.getByRole('main').getByRole('alert');
    await expect(alert).toContainText(
      'Compos des tiers C, D et peu jouées indisponibles : vérifie ta connexion, puis réessaie.',
    );
    await page.unroute('**/api/meta-rows/**');
    await alert.getByRole('button', { name: 'Réessayer' }).click();
    await expect(page.locator('main li[data-style][data-tier="D"]').first()).toBeVisible();
    await expect(alert).toHaveCount(0);
  });

  test('cochée avant que la page soit prête, la case « Afficher » charge quand même les compos', async ({ page }) => {
    await holdScripts(page);
    await page.goto('/meta', { waitUntil: 'commit' });
    await page.getByRole('checkbox', { name: /Afficher les \d+ compos des tiers C, D/ }).check();
    await expect(lowRows(page).first()).toBeVisible({ timeout: 15_000 });
  });

  test('tapée avant que la page soit prête, la recherche s’applique quand même', async ({ page }) => {
    await holdScripts(page);
    await page.goto('/meta', { waitUntil: 'commit' });
    await page.getByRole('searchbox', { name: 'Filtrer les compos' }).fill('kayle');
    await expect(page.getByRole('status').filter({ hasText: /compos?$/ })).toHaveText(/^\d+ compos?$/, {
      timeout: 15_000,
    });
    const texts = await rowTexts(page);
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) expect(text).toContain('Kayle');
  });

  test.describe('sans JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('le bouton « Afficher » n’apparaît pas : rien ne pourrait charger ces compos', async ({ page }) => {
      await page.goto('/meta');
      await expect(page.locator('main li[data-style][data-tier="S"]').first()).toBeVisible();
      await expect(page.getByText(/Afficher les \d+ compos des tiers C, D/)).toBeHidden();
    });
  });

  test('ordinateur : le nom de chaque unité s’écrit en entier, sans toucher celui de sa voisine', async ({ page }) => {
    await page.goto('/meta');
    await showLowTiers(page);
    // 1024 px : unités sous la ligne ; 1280 px : dans la ligne, cases les plus étroites ; 1440 px : cases pleines.
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const report = await unitNameReport(page.getByRole('main'));
      expect(report.count, `${width} px`).toBeGreaterThan(100);
      expect(report.cut, `${width} px : noms coupés`).toEqual([]);
      expect(report.overlapping, `${width} px : noms qui se touchent`).toEqual([]);
    }
  });

  test('l’en-tête « victoire » trie les compos par taux de victoire', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/meta');
    await expect(page.getByRole('heading', { name: 'Tier S' })).toBeAttached();
    await page.getByRole('radio', { name: 'victoire' }).check();
    // Trié par une autre colonne, la liste n'est plus rangée par tier : les lettres de tier s'effacent.
    await expect(page.getByRole('heading', { name: 'Tier S' })).toBeHidden();
    // Lignes visibles de haut en bas : leur taux de victoire (cellule « victoire ») ne doit pas remonter.
    const wins = await visibleRows(page).evaluateAll((items) =>
      items
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map((item) => Number((item as HTMLElement).innerText.match(/victoire\s*(\d+)/)?.[1])),
    );
    expect(wins.length).toBeGreaterThan(1);
    expect(wins.every((x) => Number.isFinite(x))).toBe(true);
    expect(wins).toEqual([...wins].sort((a, b) => b - a));
  });

  test('rangée par place, la liste suit la place moyenne affichée, d’un tier au suivant', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/meta');
    await showLowTiers(page);
    // Compos classées, de haut en bas : la place moyenne affichée (premier nombre à deux décimales de la ligne)
    // ne doit jamais redescendre, même au passage d'un tier au suivant.
    const averages = await page.locator('main li[data-style]:not([data-tier="rare"]):visible').evaluateAll((items) =>
      items
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map((item) => Number((item as HTMLElement).innerText.match(/(\d),(\d\d)/)?.slice(1).join('.'))),
    );
    expect(averages.length).toBeGreaterThan(10);
    expect(averages.every((x) => Number.isFinite(x))).toBe(true);
    expect(averages).toEqual([...averages].sort((a, b) => a - b));
  });

  test('chaque place moyenne montre sa marge d’erreur, expliquée au-dessus de la liste', async ({ page }) => {
    await page.goto('/meta');
    await expect(page.getByRole('main').getByText(/Le ± qui suit la place moyenne est sa marge d['’]erreur/)).toBeVisible();
    const first = visibleRows(page).first();
    await expect(first).toContainText(/\d,\d\d\s*marge d['’]erreur\s*±\s?0,\d\d/);
    const snapshot = await first.ariaSnapshot();
    expect(snapshot).toMatch(/place moy\.\s+\d,\d\d/);
    expect(snapshot).toMatch(/marge d['’]erreur\s+±\s?0,\d\d/);
    await page.goto('/en/meta');
    await expect(page.getByRole('main').getByText(/The ± after the average placement is its margin of error/)).toBeVisible();
    await expect(visibleRows(page).first()).toContainText(/\d\.\d\d\s*margin of error\s*±\s?0\.\d\d/);
  });

  test('triée par une autre colonne, chaque ligne garde la lettre de son tier', async ({ page }) => {
    const mark = (row: ReturnType<typeof visibleRows>) =>
      row.evaluate((item) => getComputedStyle(item, '::before').content);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/meta');
      // Rangée par tier, la lettre est portée par l'en-tête du groupe, pas par la ligne.
      expect(await mark(visibleRows(page).first())).toBe('none');

      await page.getByRole('radio', { name: 'jouée' }).check();
      const rows = (await visibleRows(page).all()).slice(0, 6);
      expect(rows.length).toBeGreaterThan(1);
      for (const row of rows) {
        const tier = await row.getAttribute('data-tier');
        if (tier === 'rare') {
          expect(await mark(row)).toBe('none');
          continue;
        }
        expect(await mark(row)).not.toBe('none');
        // Lecteur d'écran : « Tier S » plutôt qu'une lettre seule.
        expect(await row.ariaSnapshot()).toContain(`Tier ${tier}`);
      }
    }
  });

  test('chercher « kayle » ne garde que les compos avec Kayle, tiers bas compris', async ({ page }) => {
    // Toutes les compos avec Kayle : celles des tiers bas aussi, chargées ici pour les compter.
    await page.goto('/meta');
    await showLowTiers(page);
    const all = await page.locator('main li[data-search*="kayle"]').count();
    expect(all).toBeGreaterThan(0);

    // Page neuve, tiers bas pas encore chargés : la recherche les charge elle-même et les compte.
    await page.goto('/meta');
    await page.getByRole('searchbox', { name: 'Filtrer les compos' }).fill('kayle');
    await expect(visibleRows(page)).toHaveCount(all);
    for (const text of await rowTexts(page)) expect(text).toContain('Kayle');
    await expect(page.getByRole('status').filter({ hasText: /compos?$/ })).toHaveText(`${all} compos`);

    // Une lettre de tier affichée a toujours au moins une compo visible sous elle.
    for (const group of await page.locator('main [data-group]:visible').all()) {
      expect(await group.locator('li[data-style]:visible').count()).toBeGreaterThan(0);
    }

    // Effacer la recherche rend la liste de départ : S, A et B seulement.
    await page.getByRole('searchbox', { name: 'Filtrer les compos' }).fill('');
    await expect(page.locator('main li[data-style][data-tier="D"]').first()).toBeHidden();
    expect(await visibleRows(page).count()).toBeGreaterThan(all);
  });

  test('une recherche sans résultat le dit', async ({ page }) => {
    await page.goto('/meta');
    await page.getByRole('searchbox', { name: 'Filtrer les compos' }).fill('zzzz');
    await expect(visibleRows(page)).toHaveCount(0);
    await expect(page.getByText('Aucune compo ne correspond à « zzzz ».')).toBeVisible();
  });

  test('chaque ligne visible a un bouton « Copier le code d’équipe »', async ({ page }) => {
    await page.goto('/meta');
    const rows = await visibleRows(page).all();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      await expect(row.getByRole('button', { name: "Copier le code d'équipe" })).toHaveCount(1);
    }
  });

  test('le bouton copie le code d’équipe du jeu', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/meta');
    const row = visibleRows(page).filter({ has: page.locator('button:not([aria-disabled])') }).first();
    await row.getByRole('button', { name: "Copier le code d'équipe" }).click();
    await expect(row.getByRole('status')).toHaveText('Code copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
  });

  test('une compo sans code connu : le bouton éteint dit quel champion n’a pas de code', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/meta');
    await showLowTiers(page);
    const row = visibleRows(page).filter({ has: page.locator('button[aria-disabled="true"]') }).first();
    const button = row.getByRole('button', { name: "Copier le code d'équipe" });
    await expect(button).toBeDisabled();
    const reason = /^Code indisponible : .+ (n'a|n'ont) pas encore de code connu dans le jeu\.$/;
    await expect(button).toHaveAccessibleDescription(reason);
    await button.focus();
    await page.keyboard.press('Enter');
    const status = row.getByRole('status');
    await expect(status).toHaveText(reason);
    // La phrase passe à la ligne dans sa bulle au lieu de sortir de l'écran.
    const box = (await status.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });

  test('ordinateur : la lettre du tier reste visible quand on fait défiler ses compos', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/meta');
    const head = page.locator('main [data-group="S"] h2');
    const rows = page.locator('main li[data-style][data-tier="S"]');
    const last = await rows.last().boundingBox();
    // On amène la dernière compo S en haut de l'écran : la lettre S est toujours là, collée sous l'en-tête.
    await page.evaluate((y) => window.scrollBy(0, y - 200), last!.y);
    const box = await head.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeLessThan(200);
  });
});
