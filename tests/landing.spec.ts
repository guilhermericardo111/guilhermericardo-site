import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`landing (${lang}) shows name, selector and two areas`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expect(page.getByText('Guilherme Ricardo').first()).toBeVisible();
    await expect(page.locator('a[data-world="economics"]')).toBeVisible();
    await expect(page.locator('a[data-world="esports"]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  });
}

test('each half is fully clickable and goes to its world', async ({ page }) => {
  await page.goto('/en/');
  const box = await page.locator('a[data-world="esports"]').boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height - 20); // empty corner, not the text
  await expect(page).toHaveURL('/en/esports/');
  await page.goBack();
  const e = await page.locator('a[data-world="economics"]').boundingBox();
  await page.mouse.click(e!.x + 10, e!.y + 10);
  await expect(page).toHaveURL('/en/economics/');
});

test('halves are equal width on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/');
  const a = await page.locator('a[data-world="economics"]').boundingBox();
  const b = await page.locator('a[data-world="esports"]').boundingBox();
  expect(Math.abs(a!.width - b!.width)).toBeLessThan(2);
  expect(a!.width).toBeCloseTo(720, -1);
});

test('halves stack on mobile with no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/');
  const a = await page.locator('a[data-world="economics"]').boundingBox();
  const b = await page.locator('a[data-world="esports"]').boundingBox();
  expect(b!.y).toBeGreaterThan(a!.y);
  expect(Math.abs(a!.height - b!.height)).toBeLessThan(2);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});

test('language switch keeps the same page and is remembered', async ({ page }) => {
  await page.goto('/en/economics/');
  await page.locator('a[data-lang="pt"]').click();
  await expect(page).toHaveURL('/pt/economics/');
  await page.goto('/');
  await expect(page).toHaveURL('/pt/');
});

test('first visit follows browser language', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'pt-PT' });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page).toHaveURL('/pt/');
  const ctx2 = await browser.newContext({ locale: 'fr-FR' });
  const p2 = await ctx2.newPage();
  await p2.goto('/');
  await expect(p2).toHaveURL('/en/');
});
