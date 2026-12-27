import { test, expect, type Page } from '@playwright/test';

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function signIn(page: Page, who: 'Family (Ananya)' | 'Attendant (Reena)') {
  await page.goto('/careconnect/');
  await expect(page.getByRole('note', { name: 'About this demo' })).toContainText('Demo data. All people and places are invented.');
  await page.getByRole('button', { name: who }).click();
  await page.getByRole('button', { name: /^Sign in/ }).click();
}

test('the family member opens the seeded episode, without a server', async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, 'Family (Ananya)');
  await expect(page).toHaveURL(/\/careconnect\/#\/plans$/);
  await page.getByRole('link', { name: /Ramesh Iyer/ }).first().click();
  await expect(page.getByText(/Day 9 of 30/i).first()).toBeVisible();
  expect(await noSideScroll(page)).toBeLessThanOrEqual(0);
  // a deep link (a #/ address) opens the same screen on reload, on any static host
  await page.reload();
  await expect(page.getByText(/Day 9 of 30/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('the attendant logs a task; it is kept after a reload, and Reset demo brings the episode back', async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, 'Attendant (Reena)');
  await expect(page).toHaveURL(/\/careconnect\/#\/duty$/);
  const start = page.getByRole('button', { name: /Start my shift/ });
  if (await start.isVisible().catch(() => false)) await start.click();
  // the emergency number belongs to nobody, so a tap can't start a call
  await expect(page.getByText('0000000002 (demo number, no call)')).toBeVisible();
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  const done = page.getByRole('button', { name: /^Done · हो गया/ });
  const before = await done.count();
  expect(before).toBeGreaterThan(0);
  await done.first().click();
  await expect(done).toHaveCount(before - 1);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Done · हो गया/ })).toHaveCount(before - 1);
  expect(await noSideScroll(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page).toHaveURL(/\/careconnect\/#\/login$/);
  expect(errors).toEqual([]);
});
