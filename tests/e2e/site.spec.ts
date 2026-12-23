import { expect, test } from '@playwright/test';
import { seed } from './progress';

const PAGES = ['./', 'learn/rust/', 'learn/parcel-cli/', 'learn/parcel-cli/cli/to-json/', 'learn/http/', 'learn/http/http01/accept/', 'learn/rust/intro/run-it/', 'learn/rust/ch01/first-run/', 'learn/rust/ch01/cargo/', 'learn/rust/ch03/moves/', 'privacy/', 'licences/', 'design/'];

for (const path of PAGES) {
  test(`${path} loads without errors, foreign requests or sideways scrolling`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    page.on('pageerror', error => problems.push(String(error)));
    page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('request', request => { if (!request.url().startsWith(new URL(baseURL!).origin)) problems.push(request.url()); });
    page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    await page.goto(path, { waitUntil: 'networkidle' });
    expect(problems).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.getByRole('link', { name: 'Privacy' }).first()).toBeAttached();
    await expect(page.getByRole('link', { name: 'Licences' }).first()).toBeAttached();
  });
}

test('the licence texts are published', async ({ request }) => {
  for (const [file, words] of [['LICENSE.txt', 'MIT License'], ['LESSONS.txt', 'Attribution-ShareAlike'], ['GEIST.txt', 'OPEN FONT LICENSE'], ['LUCIDE.txt', 'ISC'], ['THIRD-PARTY-NOTICES.txt', 'react-dom']]) {
    expect(await (await request.get(`licences/${file}`)).text()).toContain(words);
  }
});

test('the theme changes and stays', async ({ page }) => {
  await page.goto('learn/rust/ch01/cargo/');
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('a saved light theme is there before the first paint', async ({ page }) => {
  await seed(page, { done: {}, theme: 'light' });
  await page.goto('./', { waitUntil: 'commit' });
  await page.waitForSelector('body');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('an unknown address shows the not-found page', async ({ page }) => {
  const response = await page.goto('learn/rust/ch01/nothing/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'This page does not exist' })).toBeVisible();
});
