import { test, expect } from '@playwright/test';

const FORM = '/projects/portugal-esports-hub/contribute/';

test('formulário: campos condicionais e organização nova', async ({ page }) => {
  await page.goto(FORM);
  await expect(page.locator('h1')).toHaveText('Sugerir uma correção ou uma organização');
  await expect(page.locator('#evidBox')).toBeHidden();
  await page.selectOption('#orgStatus', 'closed');
  await expect(page.locator('#evidBox')).toBeVisible();
  await page.selectOption('#orgStatus', 'active');
  await expect(page.locator('#evidBox')).toBeHidden();
  await expect(page.locator('#mainOtherBox')).toBeHidden();
  await page.selectOption('#mainGame', '__outro');
  await expect(page.locator('#mainOtherBox')).toBeVisible();
  await page.locator('input[name=mode][value=nova]').check({ force: true });   // o input transparente cobre o botão
  await expect(page.locator('#orgLabel')).toHaveText('Nome da organização');
  await expect(page.locator('.chip', { hasText: 'Brawl Stars' })).toBeVisible();
  await expect(page.locator('#s-linktree')).toBeVisible();
});

test('formulário: avisa do que falta antes de enviar', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/contribute', (r) => { calls++; r.fulfill({ status: 200, json: { ok: true } }); });
  await page.goto(FORM);
  await page.getByRole('button', { name: 'Enviar sugestão' }).click();
  const res = page.locator('#res');
  await expect(res).toContainText('Indica a organização.');
  await expect(res).toContainText('Junta pelo menos uma fonte');
  await page.fill('#org', 'ASP Esports');
  await page.selectOption('#orgStatus', 'closed');
  await page.fill('.s-url', 'https://exemplo.pt/noticia');
  await page.getByRole('button', { name: 'Enviar sugestão' }).click();
  await expect(res).toContainText('explica como o sabes');
  expect(calls).toBe(0);
});

test('formulário: envio válido mostra agradecimento e manda os dados certos', async ({ page }) => {
  let body: any;
  await page.route('**/api/contribute', (r) => { body = r.request().postDataJSON(); r.fulfill({ status: 200, json: { ok: true } }); });
  await page.goto(FORM);
  await page.fill('#org', 'ASP Esports');
  await page.fill('#year', '2017');
  await page.locator('input[name=dec][value="2010s"]').check({ force: true });
  await page.selectOption('#mainGame', 'Brawl Stars');
  await page.fill('#s-linktree', 'https://linktr.ee/asp');
  await page.fill('.s-url', 'https://exemplo.pt/noticia');
  await page.fill('#name', '@teste'); await page.locator('#consent').check();
  await page.waitForTimeout(3100);   // armadilha de tempo: o servidor ignora envios em menos de 3 s
  await page.getByRole('button', { name: 'Enviar sugestão' }).click();
  await expect(page.locator('#res')).toContainText('Obrigado');
  expect(body.org).toBe('ASP Esports'); expect(body.foundedYear).toBe(2017); expect(body.decades).toEqual(['2010s']);
  expect(body.mainGame).toBe('Brawl Stars'); expect(body.social.linktree).toBe('https://linktr.ee/asp');
  expect(body.sources[0].url).toBe('https://exemplo.pt/noticia'); expect(body.consent).toBe(true); expect(body.elapsed).toBeGreaterThanOrEqual(3000);
});

test('agradecimentos e painel privado', async ({ page }) => {
  await page.goto('/projects/portugal-esports-hub/thanks/');
  await expect(page.locator('h1')).toHaveText('Quem ajudou a construir o Hub');
  await expect(page.getByRole('link', { name: /Sugerir uma correção/ })).toBeVisible();
  await page.goto('/admin/contributions/');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
});

test('telemóvel: o formulário não tem scroll lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(FORM);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
