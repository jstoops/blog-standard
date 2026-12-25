# Runbook

How to run Blog Standard: the settings, releasing, the tasks done by hand, and the common problems. Every run of a task goes in the
[log](#log).

The [maintenance plan](maintenance-plan.md) has the work still to do, the [release notes](release-notes.md) what changed, and the
[session handoff](session-handoff.md) what to do next and how to work on the code.

**The repository is public.** Never write passwords, keys, database addresses or account emails here. A weakness that
isn't fixed yet goes in the maintainer's private security repository, never here, in a commit or in a pull request.

This was written from the code on 2026-12-24. Steps marked † depend on the host or on settings that couldn't be seen: check them the
first time, and correct them here.

## Contents

- [Environments](#environments)
- [Settings](#settings)
- [Releasing](#releasing)
- [Tasks](#tasks)
- [Common problems](#common-problems)
- [Log](#log)

## Environments

| | Site | Database | Auth0, Stripe and OpenAI |
|---|---|---|---|
| Development | your computer, `npm run dev`, port 3000 | a MongoDB of your own | a development tenant, test mode, a key with a small budget |
| QA | to be confirmed ([decision 1](maintenance-plan.md#decisions-for-the-maintainer)) | its own, never production's | its own tenant or application, test mode, a key with a small budget |
| Production | to be confirmed | its own | its own, live mode |

The database's **name** is `blogstandard`, written in the code. So two environments must never share a MongoDB server.

## Settings

Set at the host, and in `.env.local` for development. Copy `.env.local.sample` to start.

| Setting | What it is | Needed |
|---|---|---|
| `MONGODB_URI` | the database, with its password | yes, also to build |
| `AUTH0_SECRET` | encrypts the sessions; anyone who has it can sign in as anyone. At least 32 characters | yes |
| `AUTH0_BASE_URL` | the site's address | yes |
| `AUTH0_ISSUER_BASE_URL` | the Auth0 tenant's address | yes |
| `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` | the Auth0 application | yes |
| `OPENAI_API_KEY` | pays for the posts | yes |
| `STRIPE_SECRET_KEY` | Stripe, for the server | yes |
| `STRIPE_PRODUCT_PRICE_ID` | the price of 10 tokens. Missing from the sample (F-07) | yes |
| `STRIPE_WEBHOOK_SECRET` | proves that a webhook is from Stripe; each endpoint has its own | yes |

`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is in the sample, but nothing uses it. The number of tokens for a purchase, 10, is in
`pages/api/webhooks/stripe.js`: change it together with the price.

## Releasing

**Before:**

1. Lint and build pass, and the tests and CI once there are some.
2. **The same commit is on the QA site, and the [UAT script](uat-script.md) is approved for it.** It's the only test of Auth0, Stripe,
   OpenAI and the real database.
3. The [security review](security-review.md) is done, and nothing critical or high is open.
4. Read "Before deploying" in the [release notes](release-notes.md), and do what it says.

**Deploy:** † merge to `main`, if the host deploys from it.

**After:** signing in works, the balance shows, a post can be generated and **opened** (F-01), and Stripe's webhook answers 200. **Log** the
release, and rename "Unreleased" in the release notes.

**To roll back:** † deploy the previous version again at the host.

## Tasks

### Set up a new site

1. **Auth0:** a Regular Web Application. Allowed callback address `https://<site>/api/auth/callback`, and allowed logout address `https://<site>`.
2. **Stripe:** a product with a one-time price, whose id goes in `STRIPE_PRODUCT_PRICE_ID`. Then the [webhook](#set-up-stripes-webhook).
3. **OpenAI:** a project for this site alone, with its own key, a monthly budget and an alert.
4. **MongoDB:** its own server, a user that can only read and write `blogstandard`, and the [indexes](#add-the-indexes).
5. Set all the [settings](#settings), deploy, and do the UAT script.

### Set up Stripe's webhook

1. In Stripe, add an endpoint `https://<site>/api/webhooks/stripe`, for `payment_intent.succeeded` only.
2. Set `STRIPE_WEBHOOK_SECRET` to its signing secret, and deploy again.
3. Buy tokens in test mode, and check that the balance goes up by 10.

In development, `stripe listen --forward-to localhost:3000/api/webhooks/stripe` prints a secret of its own.

### Check the costs and balances

**When:** monthly.

1. In OpenAI, compare the month's cost with what Stripe received.
2. Count the posts and tokens. In `mongosh`, on `blogstandard`:

   ```js
   db.posts.countDocuments({ created: { $gte: new Date('2027-01-01') } })
   db.users.aggregate([{ $group: { _id: null, left: { $sum: '$availableTokens' }, least: { $min: '$availableTokens' } } }])
   ```

3. Note the numbers in a private place, and look into anything that doesn't add up.

### Change a balance by hand

**When:** a payment arrived but the tokens didn't, or after a refund. Find the user's id in Auth0 (it looks like `auth0|...`).

```js
db.users.updateOne({ auth0Id: '<id>' }, { $inc: { availableTokens: 10 } })
```

It should say that 1 was matched. Log it, without the id.

### Add the indexes

Look for duplicates before the unique one:

```js
db.users.aggregate([{ $group: { _id: '$auth0Id', n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }])
db.users.createIndex({ auth0Id: 1 }, { unique: true })
db.posts.createIndex({ userId: 1, created: -1 })
```

### Delete an account

When a writer asks, and it's really them: delete their posts by `userId`, their record in `users`, and then the user in Auth0. Stripe
keeps its records of payments. Log it, without the email.

### Change a secret

**When:** it may have leaked, or someone who had it has left.

| Secret | Where to make a new one | Effect |
|---|---|---|
| `AUTH0_SECRET` | `openssl rand -hex 32` | everyone is signed out |
| `AUTH0_CLIENT_SECRET` | Auth0, the application's settings | signing in fails until both match |
| `OPENAI_API_KEY` | OpenAI, API keys | posts fail until it's set |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe's dashboard: roll the key | payments fail until both match |
| Database password | MongoDB | the site is down until `MONGODB_URI` has it |

Set the new value at the host, **deploy again**, check the site, then revoke the old one. Log it without the value.

### Keep the packages up to date

See [Regular maintenance](maintenance-plan.md#regular-maintenance) in the plan.

## Common problems

| Problem | Cause | Fix |
|---|---|---|
| The build stops with `Invalid/Missing environment variable: "MONGODB_URI"` | it isn't set | set it, to anything for a build without a database |
| A new post doesn't open, and New post shows again | F-01 | [task 1](maintenance-plan.md#1-make-saved-posts-open) |
| "Generating..." doesn't stop | the AI or the database failed, or the request was refused (F-02, F-03) | look at the host's log, then reload the page |
| OpenAI answers 401 or 429 in the log | a wrong key, or the budget is used up | correct the key, or see why the budget is gone before raising it |
| "Add tokens" does nothing | Stripe refused: often `STRIPE_PRODUCT_PRICE_ID` isn't set, or is from the other mode | the host's log says why |
| Paid, but no tokens | the webhook. In Stripe, look at its deliveries. None: [set it up](#set-up-stripes-webhook). 500: a wrong `STRIPE_WEBHOOK_SECRET`, or the database is down | correct it, then resend the event, and check the balance |
| Auth0 says "Callback URL mismatch" | the site's address isn't allowed in Auth0, or `AUTH0_BASE_URL` is wrong | correct both |
| Every signed-in page fails for one person | their profile picture is on another host (F-11) | F-11 |

## Log

Newest first. One line for each run of a task, each release, and anything else done by hand to a hosted site or a database. Never a
password, key, address or email.

| Date | What | Where | Commit | Who | Result |
|---|---|---|---|---|---|
| 2026-12-24 | Searched the Git history for secrets | GitHub | `50c861d` | a Claude Code session, for the maintainer | none found |
