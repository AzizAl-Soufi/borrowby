import type { Page, Route } from '@playwright/test';

export const STORAGE_KEY = 'ferrous-labs';

/** Opens the app with this saved progress. A later page load keeps what the app saved itself. */
export const seed = (page: Page, saved: object) =>
  page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [STORAGE_KEY, JSON.stringify(saved)]);

/** Opens a page and waits until it reacts. The app saves the quests of the day as soon as it runs. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForFunction(key => localStorage.getItem(key)?.includes('"quests":{'), STORAGE_KEY);
}

export const readSaved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), STORAGE_KEY);

interface Request {
  code: string;
  tests: boolean;
  edition: string;
}

/** Answers for the Rust Playground, so that the tests need no network. */
export const mockPlayground = (page: Page, answer: (request: Request) => object) =>
  page.route('https://play.rust-lang.org/execute', (route: Route) =>
    route.fulfill({ json: { success: true, stdout: '', stderr: '', ...answer(route.request().postDataJSON()) }, headers: { 'access-control-allow-origin': '*' } }));
