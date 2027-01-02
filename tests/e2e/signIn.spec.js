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
  expect(cookies.filter(({ name }) => /session/i.test(name))).toEqual([]);
});

test('a visitor signs in from the home page, and stays signed in between pages', async ({
  page,
}) => {
  await page.route('**/_next/image?*', (route) => route.abort());

  await page.goto('/');
  await page.getByRole('link', { name: 'Begin' }).click();
  // Without tokens there is nothing to generate with
  await expect(page).toHaveURL('/token-topup');
  await expect(page.getByText(NEW_USER.email)).toBeVisible();

  await page.getByRole('link', { name: 'New post' }).click();
  await page.reload();
  await expect(page).toHaveURL('/token-topup');
  await expect(page.getByText(NEW_USER.email)).toBeVisible();
});

test('the sign-in routes that the site does not use are off', async ({ request }) => {
  const answers = await Promise.all([
    request.post('/auth/passwordless/start', { data: {} }),
    request.get('/auth/access-token'),
    request.get('/me/anything'),
  ]);
  expect(answers.map((answer) => answer.status())).toEqual([404, 404, 404]);
});
