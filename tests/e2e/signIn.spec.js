import { expect, test } from '@playwright/test';
import { NEW_USER, SITE_URL } from './settings';

test('a visitor signs in, comes back to the page they wanted, and signs out', async ({
  page,
}) => {
  // The profile picture is on another site
  await page.route('**/_next/image?*', (route) => route.abort());

  // Signed out, a page asks to sign in and an API route refuses
  expect((await page.request.post('/api/getPosts')).status()).toBe(401);

  // The stand-in for Auth0 signs in at once, so this goes there and back
  await page.goto('/success');
  await expect(page).toHaveURL('/success');
  await expect(page.getByText('Thank you for your purchase')).toBeVisible();
  await expect(page.getByText(NEW_USER.email)).toBeVisible();
  await expect(page.getByText('0 tokens available')).toBeVisible();

  await page.getByRole('link', { name: 'Logout' }).click();
  await expect(page).toHaveURL(`${SITE_URL}/`);
  await expect(page.getByRole('link', { name: 'Begin' })).toBeVisible();
  expect((await page.request.post('/api/getPosts')).status()).toBe(401);
  const cookies = await page.context().cookies(SITE_URL);
  expect(cookies.filter(({ name }) => name.startsWith('appSession'))).toEqual([]);
});
