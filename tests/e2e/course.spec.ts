import { expect, test } from '@playwright/test';
import { mockPlayground, open, readSaved, seed } from './progress';

const PASSED = 'test tests::greets_the_shift ... ok\n';

test('the landing page leads to a course, a chapter and a lesson, and back', async ({ page }) => {
  await open(page, './');
  await expect(page.getByRole('link', { name: 'Start learning' })).toBeVisible();
  await page.getByRole('link', { name: 'Learn Rust', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Start the course' })).toBeVisible();
  await page.getByRole('button', { name: 'Ownership', exact: true }).click();
  await page.getByRole('region', { name: 'Ownership lessons' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/borrowby\/learn\/rust\/ch03\//);
  await page.getByRole('link', { name: 'Back to Learn Rust' }).click();
  await expect(page.getByRole('region', { name: 'Ownership lessons' })).toBeVisible();
});

test('each course carries on at its own next lesson', async ({ page }) => {
  await seed(page, { done: { 'ch01/first-run': '2026-01-02', 'cli/to-json': '2026-01-03' }, last: 'cli/to-json' });
  await open(page, 'learn/parcel-cli/');
  await expect(page.getByText('Up next is Read it back.')).toBeVisible();
  await open(page, 'learn/rust/');
  await expect(page.getByText('Up next is Cargo and project layout.')).toBeVisible();
  await open(page, './');
  await expect(page.getByText('Up next is Read it back.')).toBeVisible();
});

test('a new learner starts at the intro', async ({ page }) => {
  await open(page, 'learn/rust/');
  await page.getByRole('link', { name: 'Start the course' }).click();
  await expect(page).toHaveURL(/\/learn\/rust\/intro\/run-it\/$/);
});

test('saved progress without a last lesson skips the intro', async ({ page }) => {
  await seed(page, { done: { 'ch01/first-run': '2026-01-02' } });
  await open(page, 'learn/rust/');
  await expect(page.getByText('Up next is Cargo and project layout.')).toBeVisible();
});

test('the intro leads on to the first chapter', async ({ page }) => {
  const done = Object.fromEntries(['run-it', 'why-rust', 'compiler-helps', 'xp-and-quests', 'install'].map(id => [`intro/${id}`, '2026-01-02']));
  await seed(page, { done, last: 'intro/install' });
  await open(page, 'learn/rust/');
  await expect(page.getByText('Up next is Your first run at Crateline.')).toBeVisible();
});

test('the last lesson of a course leads back to the course', async ({ page }) => {
  const last = JSON.parse(await (await import('node:fs/promises')).readFile('src/generated/catalog.json', 'utf8'))[0].levels.at(-1).chapters.at(-1).lessons.at(-1).key;
  await seed(page, { done: { [last]: '2026-01-02' } });
  await open(page, `learn/rust/${last}/`);
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
  await page.getByRole('link', { name: 'Back to the course' }).click();
  await expect(page).toHaveURL(/\/learn\/rust\/$/);
});

test('an address of the first version opens its lesson', async ({ page }) => {
  await page.goto('./#/ch01/first-error');
  await expect(page).toHaveURL(/\/borrowby\/learn\/rust\/ch01\/first-error\/$/);
});

test('a passed task earns XP and offers the next lesson', async ({ page }) => {
  await mockPlayground(page, ({ tests }) => ({ stdout: tests ? PASSED : 'Good morning, Crateline!\n' }));
  await open(page, 'learn/rust/ch01/first-run/');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('All checks passed.')).toBeVisible();
  await expect(page.getByText('+10 XP')).toBeVisible();
  await page.getByRole('link', { name: 'Next lesson' }).click();
  await expect(page).toHaveURL(/ch01\/cargo\/$/);
  expect((await readSaved(page)).earned).toEqual({ 'ch01/first-run': 10 });
});

test('a failed task shows the compiler message and ends the run of first tries', async ({ page }) => {
  await seed(page, { done: {}, spree: 4 });
  await mockPlayground(page, () => ({ success: false, stderr: 'error[E0382]: borrow of moved value' }));
  await open(page, 'learn/rust/ch01/first-run/');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('It did not compile. Start with the first error.')).toBeVisible();
  await expect(page.getByText('error[E0382]: borrow of moved value')).toBeVisible();
  expect((await readSaved(page)).spree).toBe(0);
});

test('an unreachable Playground can be replaced by a local pass', async ({ page }) => {
  await page.route('https://play.rust-lang.org/execute', route => route.abort());
  await open(page, 'learn/rust/ch01/first-run/');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'I passed it in VS Code: mark complete' }).click();
  await expect(page.getByText('This lesson is marked complete.')).toBeVisible();
});

test('the editor saves code, indents, and resets to the starter', async ({ page }) => {
  await open(page, 'learn/rust/ch01/first-run/');
  const editor = page.getByRole('textbox');
  await editor.press('ControlOrMeta+a');
  await editor.pressSequentially('fn a() {\nlet x = 1;');
  await expect(editor).toHaveValue('fn a() {\n    let x = 1;');
  await editor.press('Shift+Tab');
  await expect(editor).toHaveValue('fn a() {\nlet x = 1;');
  await page.reload();
  await expect(editor).toHaveValue('fn a() {\nlet x = 1;');
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('button', { name: 'Yes, reset' }).click();
  await expect(editor).toHaveValue(/Hello, world!/);
  await expect.poll(async () => (await readSaved(page)).code).toEqual({});
});

test('opening the solution halves the XP', async ({ page }) => {
  await open(page, 'learn/rust/ch01/first-run/');
  await page.getByRole('button', { name: 'Solution' }).click();
  await page.getByRole('button', { name: 'Show the solution' }).click();
  await expect(page.getByText('This is one possible solution.')).toBeVisible();
  await expect(page.getByText('5 XP', { exact: true })).toBeVisible();
});

test('a quiz works from the keyboard', async ({ page }) => {
  await open(page, 'learn/rust/ch01/cargo/');
  await expect(page.getByRole('button', { name: 'Check answer' })).toBeDisabled();
  // Tries every option of each question until the lesson is passed.
  const next = page.getByRole('link', { name: 'Next lesson' });
  for (let question = 0; question < 2 && !(await next.isVisible()); question++) {
    for (const letter of 'abcd') {
      await page.keyboard.press(letter);
      await page.keyboard.press('Enter');
      if (await page.getByText('That is the right answer.').isVisible()) break;
    }
    const onwards = page.getByRole('button', { name: 'Next question' });
    if (await onwards.isVisible()) await page.keyboard.press('Enter');
  }
  await expect(next).toBeVisible();
  expect(Object.keys((await readSaved(page)).done)).toEqual(['ch01/cargo']);
});
