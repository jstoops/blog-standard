import { randomUUID } from 'node:crypto';
import { generateSessionCookie } from '@auth0/nextjs-auth0/testing';
import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { requireLocalUri } from '../local-uri';
import { AUTH0_SECRET, SITE_URL } from './settings';

// The site always uses the database `blogstandard`, which may have a developer's own data. So the
// test makes a user of its own, and only deletes that user and their posts.
const auth0Id = `auth0|browser-test-${randomUUID()}`;
let client;
let db;
let userId;

test.beforeAll(async () => {
  client = await new MongoClient(
    requireLocalUri(process.env.TEST_MONGODB_URI)
  ).connect();
  db = client.db('blogstandard');
  const user = await db
    .collection('users')
    .insertOne({ auth0Id, availableTokens: 3 });
  userId = user.insertedId;
});

test.afterAll(async () => {
  if (userId) {
    await db.collection('posts').deleteMany({ userId });
    await db.collection('users').deleteOne({ _id: userId });
  }
  await client?.close();
});

test('a writer generates a post, opens it again and deletes it', async ({
  context,
  page,
}) => {
  const session = await generateSessionCookie(
    {
      user: {
        sub: auth0Id,
        name: 'Test Writer',
        email: 'writer@example.com',
        picture: 'https://s.gravatar.com/avatar/0',
      },
    },
    { secret: AUTH0_SECRET }
  );
  await context.addCookies([
    { name: 'appSession', value: session, url: SITE_URL },
  ]);
  // The profile picture is on another site
  await page.route('**/_next/image?*', (route) => route.abort());

  await page.goto('/post/new');
  await expect(page.getByText('writer@example.com')).toBeVisible();
  await expect(page.getByText('3 tokens available')).toBeVisible();

  const [topic, keywords] = await page.getByRole('textbox').all();
  await topic.fill('Caring for a cactus');
  await keywords.fill('cactus,watering');
  await page.getByRole('button', { name: 'Generate' }).click();

  // The new post opens by itself
  await expect(page).toHaveURL(/\/post\/[0-9a-f]{24}$/);
  const heading = page.getByRole('heading', { name: 'A made-up post' });
  await expect(heading).toBeVisible();
  await expect(page.getByText('A made-up title')).toBeVisible();
  await expect(page.getByText('A made-up description')).toBeVisible();
  await expect(page.getByText('watering')).toBeVisible();
  await expect(page.getByText('2 tokens available')).toBeVisible();

  // And from the list
  const postUrl = page.url();
  await page.goto('/post/new');
  const inList = page.getByRole('link', { name: 'Caring for a cactus' });
  await inList.click();
  await expect(page).toHaveURL(postUrl);
  await expect(heading).toBeVisible();

  await page.getByRole('button', { name: 'Delete post' }).click();
  await page.getByRole('button', { name: 'confirm delete' }).click();
  await expect(page).toHaveURL('/post/new');
  await expect(inList).toHaveCount(0);
  expect(await db.collection('posts').countDocuments({ userId })).toBe(0);
});
