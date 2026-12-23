import { expect, test } from '@playwright/test';
import { open, readSaved, seed } from './progress';

test('an export from the first version still imports', async ({ page }) => {
  // No earned XP, quests or gems: that is how the oldest files look.
  const old = { done: { 'ch03/moves': '2026-01-02', 'ch20/server': '2026-01-03' }, code: { 'ch03/moves': 'x' }, theme: 'light', last: 'ch03/moves' };
  await open(page, './');
  await page.locator('input[type=file]').setInputFiles({ name: 'ferrous-labs-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) });
  await expect(page.getByText('Your progress was imported.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'You are on level 2' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect((await readSaved(page)).done).toEqual(old.done);
});

test('an export holds the saved progress', async ({ page }) => {
  await seed(page, { done: { 'ch01/cargo': '2026-01-02' }, gems: 12 });
  await open(page, './');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('borrowby-progress.json');
  const saved = JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'));
  expect([saved.done, saved.gems]).toEqual([{ 'ch01/cargo': '2026-01-02' }, 12]);
});

test('a file that is no export changes nothing', async ({ page }) => {
  await seed(page, { done: { 'ch01/cargo': '2026-01-02' } });
  await open(page, './');
  await page.locator('input[type=file]').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('[1]') });
  await expect(page.getByText('That file is not a Borrowby export.')).toBeVisible();
  expect((await readSaved(page)).done).toEqual({ 'ch01/cargo': '2026-01-02' });
});
