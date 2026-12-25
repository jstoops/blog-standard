// Every change to a writer's balance goes through here. Each is a single update of the user's own
// record, so that requests at the same moment can't use or add the same tokens twice.

export const TOKENS_PER_PURCHASE = 10;

let indexPromise;

// Two first payments at the same moment must not make two records for one user.
const ensureUserIndex = (db) => {
  if (!indexPromise) {
    indexPromise = db
      .collection('users')
      .createIndex({ auth0Id: 1 }, { unique: true })
      .catch((error) => {
        indexPromise = undefined;
        throw error;
      });
  }
  return indexPromise;
};

// Updates the user's record, or makes it. If the filter doesn't match a user who exists, the unique
// index refuses a second record. That means either that another request has just made the record, so
// try once more, or that this payment was already handled, and then the second try changes nothing.
const updateOrCreateUser = async (db, filter, update) => {
  await ensureUserIndex(db);
  const users = db.collection('users');
  try {
    const result = await users.updateOne(filter, update, { upsert: true });
    return result.modifiedCount + result.upsertedCount > 0;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const result = await users.updateOne(filter, update);
    return result.modifiedCount > 0;
  }
};

const list = (field) => ({ $ifNull: [`$${field}`, []] });
const balance = { $ifNull: ['$availableTokens', 0] };

// Takes one token, and returns the user, or null if there was none to take.
export const takeToken = async (db, auth0Id) => {
  const { value } = await db
    .collection('users')
    .findOneAndUpdate(
      { auth0Id, availableTokens: { $gte: 1 } },
      { $inc: { availableTokens: -1 } }
    );
  return value;
};

export const giveTokenBack = (db, auth0Id) =>
  db
    .collection('users')
    .updateOne({ auth0Id }, { $inc: { availableTokens: 1 } });

// Adds the tokens of a purchase, once for each payment. A payment that was already refunded, because
// Stripe's messages came in the wrong order, is noted but adds nothing.
export const addPurchase = (db, auth0Id, paymentId) =>
  updateOrCreateUser(db, { auth0Id, payments: { $ne: paymentId } }, [
    {
      $set: {
        availableTokens: {
          $add: [
            balance,
            { $cond: [{ $in: [paymentId, list('refunds')] }, 0, TOKENS_PER_PURCHASE] },
          ],
        },
        payments: { $concatArrays: [list('payments'), [paymentId]] },
      },
    },
  ]);

// Takes the tokens of a refunded purchase back, once for each payment. Tokens that were already used
// can't be taken back, so the balance stops at 0.
export const refundPurchase = (db, auth0Id, paymentId) =>
  updateOrCreateUser(db, { auth0Id, refunds: { $ne: paymentId } }, [
    {
      $set: {
        availableTokens: {
          $cond: [
            { $in: [paymentId, list('payments')] },
            { $max: [0, { $subtract: [balance, TOKENS_PER_PURCHASE] }] },
            balance,
          ],
        },
        refunds: { $concatArrays: [list('refunds'), [paymentId]] },
      },
    },
  ]);
