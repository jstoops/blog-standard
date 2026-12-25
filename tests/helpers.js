import { MongoClient } from 'mongodb';
import { requireLocalUri } from './local-uri';

// A database of its own for each test file, never the site's `blogstandard`.
export const testClient = new MongoClient(
  requireLocalUri(process.env.TEST_MONGODB_URI),
  { serverSelectionTimeoutMS: 5000 }
);
export const testDb = testClient.db(
  `blogstandard_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`
);

// Stands in for lib/mongodb.js, whichever database the code asks for.
export const fakeClientPromise = Promise.resolve({ db: () => testDb });

export const balanceOf = async (auth0Id) =>
  (await testDb.collection('users').findOne({ auth0Id }))?.availableTokens;

// Calls an API route, and fails if it ends without an answer.
export const call = async (handler, req) => {
  const answer = { status: undefined, body: undefined };
  const res = {
    setHeader() {},
    status(code) {
      answer.status = code;
      return res;
    },
    json(body) {
      answer.body = body;
      return res;
    },
    end() {
      answer.body ??= null;
      return res;
    },
  };
  await handler(req, res);
  if (answer.body === undefined) throw new Error('The route gave no answer');
  return answer;
};
