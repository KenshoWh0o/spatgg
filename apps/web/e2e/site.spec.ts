import { expect, test } from '@playwright/test';

/** Le site vu de l'extérieur : image de partage, consigne aux moteurs, robots.txt, plan du site, /favicon.ico. */
test.describe('partage et moteurs de recherche', () => {
  test('l’image de partage a une adresse absolue en https, pas sur un domaine qui ne répond pas', async ({ page }) => {
    await page.goto('/');
    const image = await page.locator('meta[property="og:image"]').first().getAttribute('content');
    expect(image).toMatch(/^https:\/\/[^/]+\/brand\/og-image\.png$/);
    expect(new URL(image!).hostname).not.toBe('spatgg.com');
    const response = await page.request.get(new URL(image!).pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });

  test('en bêta, chaque page demande aux moteurs de ne pas l’indexer', async ({ page }) => {
    for (const path of ['/', '/meta', '/en/stats']) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    }
  });

  test('robots.txt laisse les robots lire les pages, sans annoncer le plan du site pendant la bêta', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^text\/plain/);
    const text = await response.text();
    expect(text).toMatch(/^User-Agent: \*$/im);
    expect(text).toMatch(/^Allow: \/$/m);
    expect(text).not.toMatch(/Disallow|Sitemap/i);
  });

  test('le plan du site liste les pages en français et en anglais, reliées entre elles', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/xml/);
    const xml = await response.text();
    expect(xml).toMatch(/<loc>https:\/\/[^<]+\/meta<\/loc>/);
    expect(xml).toMatch(/<loc>https:\/\/[^<]+\/en\/meta<\/loc>/);
    expect(xml).toMatch(/<loc>https:\/\/[^<]+\/meta\/[^<]+<\/loc>/);
    expect(xml).toMatch(/hreflang="en"/);
    expect(xml).not.toContain('/profile');
  });

  test('/favicon.ico répond par une vraie icône (16, 32 et 48 px)', async ({ request }) => {
    const response = await request.get('/favicon.ico');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\/(x-icon|vnd\.microsoft\.icon)/);
    // En-tête d'un fichier .ico : réservé (0, 0), type icône (1, 0), nombre d'images (3, 0).
    expect([...(await response.body()).subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
  });
});
