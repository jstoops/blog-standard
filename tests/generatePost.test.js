import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { balanceOf, call, testClient, testDb } from './helpers';

const { chat } = vi.hoisted(() => ({ chat: vi.fn() }));

vi.mock('../lib/mongodb', async () => ({
  default: (await import('./helpers')).fakeClientPromise,
}));
vi.mock('../lib/auth0', () => ({
  auth0: {
    getSession: async () => ({ user: { sub: 'auth0|writer' } }),
    withApiAuthRequired: (handler) => handler,
  },
}));
vi.mock('openai', () => ({
  Configuration: class {},
  OpenAIApi: class {
    createChatCompletion = chat;
  },
}));

const { default: generatePost } = await import('../pages/api/generatePost');

const reply = (content) => ({ data: { choices: [{ message: { content } }] } });
const isSeo = (request) => request.response_format?.type === 'json_object';
const goodAi = async (request) => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  return reply(
    isSeo(request) ? '{"title":"T","metaDescription":"D"}' : '# A post'
  );
};

const generate = (body = { topic: 'cats', keywords: 'cat, pet' }) =>
  call(generatePost, { method: 'POST', body });
const setBalance = (availableTokens) =>
  testDb
    .collection('users')
    .insertOne({ auth0Id: 'auth0|writer', availableTokens });
const countPosts = () => testDb.collection('posts').countDocuments();

beforeEach(async () => {
  await testDb.collection('users').deleteMany({});
  await testDb.collection('posts').deleteMany({});
  chat.mockReset().mockImplementation(goodAi);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(async () => {
  await testDb.dropDatabase();
  await testClient.close();
});

describe('generating a post', () => {
  it('saves the post and uses one token', async () => {
    await setBalance(3);
    const { status, body } = await generate();
    expect(status).toBe(200);
    const post = await testDb.collection('posts').findOne();
    expect(body.postId).toEqual(post._id);
    expect(post).toMatchObject({
      topic: 'cats',
      postContent: '# A post',
      title: 'T',
      metaDescription: 'D',
    });
    expect(await balanceOf('auth0|writer')).toBe(2);
  });

  it('makes only as many posts as there are tokens, for requests at the same moment', async () => {
    await setBalance(2);
    const answers = await Promise.all(Array.from({ length: 8 }, () => generate()));
    expect(answers.map((a) => a.status).sort()).toEqual([
      200, 200, 403, 403, 403, 403, 403, 403,
    ]);
    expect(await countPosts()).toBe(2);
    expect(chat).toHaveBeenCalledTimes(4);
    expect(await balanceOf('auth0|writer')).toBe(0);
  });

  it.each([0, -4])('refuses a balance of %i without asking the AI', async (balance) => {
    await setBalance(balance);
    expect((await generate()).status).toBe(403);
    expect(chat).not.toHaveBeenCalled();
    expect(await balanceOf('auth0|writer')).toBe(balance);
  });

  it('refuses someone who never bought tokens', async () => {
    expect((await generate()).status).toBe(403);
    expect(chat).not.toHaveBeenCalled();
  });

  it.each([
    ['no topic', { topic: '', keywords: 'cat' }],
    ['no keywords', { topic: 'cats' }],
    ['a long topic', { topic: 'c'.repeat(81), keywords: 'cat' }],
  ])('refuses %s, and keeps the token', async (_, body) => {
    await setBalance(1);
    expect((await generate(body)).status).toBe(422);
    expect(chat).not.toHaveBeenCalled();
    expect(await balanceOf('auth0|writer')).toBe(1);
  });

  it.each([
    ['the post fails', async () => Promise.reject(new Error('down'))],
    ['the post is empty', async (r) => (isSeo(r) ? goodAi(r) : reply(''))],
    [
      'the title fails',
      async (r) => (isSeo(r) ? Promise.reject(new Error('down')) : goodAi(r)),
    ],
    [
      'the title is not JSON',
      async (r) => (isSeo(r) ? reply('not JSON') : goodAi(r)),
    ],
  ])('gives the token back when %s', async (_, ai) => {
    await setBalance(1);
    chat.mockImplementation(ai);
    expect((await generate()).status).toBe(500);
    expect(await countPosts()).toBe(0);
    expect(await balanceOf('auth0|writer')).toBe(1);
  });

  it('gives the token back when the post cannot be saved', async () => {
    await setBalance(1);
    await testDb.command({ collMod: 'posts', validator: { never: 1 } });
    try {
      expect((await generate()).status).toBe(500);
    } finally {
      await testDb.command({ collMod: 'posts', validator: {} });
    }
    expect(await balanceOf('auth0|writer')).toBe(1);
  });
});
