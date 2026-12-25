import { Readable } from 'node:stream';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { balanceOf, call, testClient, testDb } from './helpers';

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }));

vi.mock('../lib/mongodb', async () => ({
  default: (await import('./helpers')).fakeClientPromise,
}));
// Stripe's own library, so that signatures are really checked. Only the request to Stripe is replaced.
vi.mock('stripe', async (importActual) => {
  const { default: stripeInit } = await importActual();
  return {
    default: (...args) => {
      const stripe = stripeInit(...args);
      stripe.checkout.sessions.retrieve = retrieve;
      return stripe;
    },
  };
});

const { default: webhook } = await import('../pages/api/webhooks/stripe');
const { default: stripeInit } = await import('stripe');
const stripe = stripeInit('sk_test_none');

const WRITER = 'auth0|writer';
const lineItems = (price = 'price_tokens', quantity = 1) => ({
  line_items: { data: [{ price: { id: price }, quantity }] },
});

const send = (type, object, { secret = 'whsec_test', id = 'evt_1' } = {}) => {
  const payload = JSON.stringify({ id, object: 'event', type, data: { object } });
  const req = Readable.from([Buffer.from(payload)]);
  req.method = 'POST';
  req.headers = {
    'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret }),
  };
  return call(webhook, req);
};
const paid = (payment = 'pi_1', changes, options) =>
  send(
    'checkout.session.completed',
    {
      id: `cs_${payment}`,
      payment_status: 'paid',
      payment_intent: payment,
      metadata: { sub: WRITER },
      ...changes,
    },
    options
  );
const refunded = (payment = 'pi_1', changes) =>
  send('charge.refunded', {
    id: `ch_${payment}`,
    refunded: true,
    payment_intent: payment,
    metadata: { sub: WRITER },
    ...changes,
  });
const users = testDb.collection('users');

beforeEach(async () => {
  await users.deleteMany({});
  retrieve.mockReset().mockResolvedValue(lineItems());
  for (const method of ['log', 'warn', 'error']) {
    vi.spyOn(console, method).mockImplementation(() => {});
  }
});

afterAll(async () => {
  await testDb.dropDatabase();
  await testClient.close();
});

describe('a payment', () => {
  it('adds 10 tokens, to a new and to an existing user', async () => {
    expect((await paid('pi_1')).status).toBe(200);
    expect(await balanceOf(WRITER)).toBe(10);
    await paid('pi_2');
    expect(await balanceOf(WRITER)).toBe(20);
    expect(await users.countDocuments()).toBe(1);
  });

  it('counts once when Stripe repeats the event', async () => {
    await paid();
    expect((await paid()).status).toBe(200);
    expect((await paid('pi_1', {}, { id: 'evt_2' })).status).toBe(200);
    expect(await balanceOf(WRITER)).toBe(10);
  });

  it('counts once when the same event arrives many times at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 8 }, () => paid()));
    expect(answers.every((a) => a.status === 200)).toBe(true);
    expect(await balanceOf(WRITER)).toBe(10);
    expect(await users.countDocuments()).toBe(1);
  });

  it('counts every one of several first payments at the same moment', async () => {
    await Promise.all(['pi_1', 'pi_2', 'pi_3', 'pi_4'].map((id) => paid(id)));
    expect(await balanceOf(WRITER)).toBe(40);
    expect(await users.countDocuments()).toBe(1);
  });

  it('counts when a slower way to pay succeeds later', async () => {
    const changes = { payment_status: 'unpaid' };
    await paid('pi_1', changes);
    expect(await balanceOf(WRITER)).toBeUndefined();
    await send('checkout.session.async_payment_succeeded', {
      id: 'cs_pi_1',
      payment_status: 'paid',
      payment_intent: 'pi_1',
      metadata: { sub: WRITER },
    });
    expect(await balanceOf(WRITER)).toBe(10);
  });

  it.each([
    ['another product', lineItems('price_other')],
    ['another quantity', lineItems('price_tokens', 2)],
    ['nothing', { line_items: { data: [] } }],
  ])('adds nothing for %s', async (_, items) => {
    retrieve.mockResolvedValue(items);
    expect((await paid()).status).toBe(200);
    expect(await users.countDocuments()).toBe(0);
  });

  it('adds nothing without a user', async () => {
    expect((await paid('pi_1', { metadata: {} })).status).toBe(200);
    expect(await users.countDocuments()).toBe(0);
  });

  it('adds nothing for a payment made outside the checkout', async () => {
    await send('payment_intent.succeeded', { id: 'pi_1', metadata: { sub: WRITER } });
    expect(await users.countDocuments()).toBe(0);
  });

  it('asks Stripe to send it again when it cannot be handled, and then counts it', async () => {
    retrieve.mockRejectedValueOnce(new Error('down'));
    expect((await paid()).status).toBe(500);
    expect((await paid()).status).toBe(200);
    expect(await balanceOf(WRITER)).toBe(10);
  });
});

describe('a refund', () => {
  it('takes the 10 tokens back once', async () => {
    await paid('pi_1');
    await paid('pi_2');
    await refunded('pi_1');
    expect((await refunded('pi_1')).status).toBe(200);
    expect(await balanceOf(WRITER)).toBe(10);
  });

  it('stops at 0 when some were used', async () => {
    await paid();
    await users.updateOne({ auth0Id: WRITER }, { $inc: { availableTokens: -4 } });
    await refunded();
    expect(await balanceOf(WRITER)).toBe(0);
  });

  it('gives the same balance when it arrives before the payment', async () => {
    await refunded();
    await paid();
    expect(await balanceOf(WRITER)).toBe(0);
  });

  it('takes nothing for part of the amount, or for a payment that added none', async () => {
    await paid('pi_1');
    await refunded('pi_1', { refunded: false });
    await refunded('pi_other');
    expect(await balanceOf(WRITER)).toBe(10);
  });
});

describe('what is refused', () => {
  it('answers 400 to a wrong signature', async () => {
    expect((await paid('pi_1', {}, { secret: 'whsec_wrong' })).status).toBe(400);
    expect(await users.countDocuments()).toBe(0);
  });

  it('answers 405 to anything but POST', async () => {
    expect((await call(webhook, { method: 'GET', headers: {} })).status).toBe(405);
  });
});
