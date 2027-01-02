import { format } from 'node:util';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { call, testClient, testDb } from './helpers';

vi.mock('../lib/mongodb', async () => ({
  default: (await import('./helpers')).fakeClientPromise,
}));
vi.mock('../lib/auth0', () => ({
  auth0: {
    getSession: async () => ({
      user: { sub: 'auth0|writer', email: 'writer@example.com' },
    }),
    withApiAuthRequired: (handler) => handler,
  },
}));
vi.mock('stripe', () => ({
  default: () => ({
    checkout: {
      sessions: { create: async () => ({ url: 'https://stripe.invalid' }) },
    },
  }),
}));

const { default: addTokens } = await import('../pages/api/addTokens');
const { default: deletePost } = await import('../pages/api/deletePost');

let logged;

beforeEach(async () => {
  logged = [];
  for (const method of ['log', 'info', 'warn', 'error', 'debug']) {
    vi.spyOn(console, method).mockImplementation((...args) => {
      logged.push(format(...args));
    });
  }
  await testDb.collection('users').deleteMany({});
  await testDb.collection('users').insertOne({ auth0Id: 'auth0|writer' });
});

afterAll(async () => {
  await testDb.dropDatabase();
  await testClient.close();
});

it('buying tokens logs nothing about the user or the request', async () => {
  const { status } = await call(addTokens, {
    method: 'POST',
    headers: { host: 'from-the-request.example' },
  });
  expect(status).toBe(200);
  expect(logged).toEqual([]);
});

it('deleting a post logs nothing about the request', async () => {
  const { status } = await call(deletePost, {
    method: 'POST',
    body: { postId: '0123456789abcdef01234567' },
  });
  expect(status).toBe(200);
  expect(logged).toEqual([]);
});
