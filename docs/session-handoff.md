# Session handoff

Practical notes for picking up the work in [maintenance-plan.md](maintenance-plan.md) in a new session. Read the plan first. Releasing, tasks
and common problems are in [runbook.md](runbook.md).

**What to do next, and the open questions,** are in [next-session.md](next-session.md).

## Where things stand (2026-12-24)

The code was reviewed and these documents written. Nothing in the code has changed yet. There are no tests and no CI.

**Start here:** [task 1](maintenance-plan.md#1-make-saved-posts-open), a renamed file, then the packages and the security fixes.

**The security findings aren't in this repository.** They're in the maintainer's private security repository.

**Only the maintainer can do these:**

- Say where the site is hosted, and what it's for ([decisions](maintenance-plan.md#decisions-for-the-maintainer) 1 and 2).
- Go through [the settings](security-review.md#4-settings-outside-the-code).

## Workflow

The same as the maintainer's other sites:

- **One area per pull request,** on its own branch from the latest `main`. Open one only when asked. The maintainer reviews
  and merges.
- **Pull requests say** what changed, the bugs found, how the tests were checked against the old code, and changes in
  behaviour.
- **Update with the change:** the [specification](specification.md) when the site does something new, the
  [decision log](architecture.md#design-decision-log) for a design decision, and the [release notes](release-notes.md) once the
  pull request has a number.
- **The repository is public.** Never commit keys or database addresses, or describe a weakness that isn't fixed.

## Commands

```bash
npm ci
cp .env.local.sample .env.local   # then fill it in, and add STRIPE_PRODUCT_PRICE_ID
npm run dev                       # port 3000
npm run lint
npm run build                     # needs MONGODB_URI set to anything
npm start                         # the built site
```

## In a cloud session

- **Auth0, Stripe and OpenAI may be blocked,** and no hosted database can be reached. Never ask for its address in the chat.
- **To run the real site,** use a **throwaway copy** with a local MongoDB (the `mongodb` package of conda-forge works), and:
  - a made-up session: `generateSessionCookie` from `@auth0/nextjs-auth0/testing`, with the same `AUTH0_SECRET`, sent as the cookie `appSession`
  - a small local server in place of OpenAI: set `basePath` in `new Configuration(...)` to it
  - signed webhooks: `stripe.webhooks.generateTestHeaderString`

  This is how the "Seen" problems in the plan were reproduced.
- **Work on Linux,** or F-01 may not show.

## Gotchas

- **`res.status(403)` alone doesn't answer.** It needs `.json()` or `.end()`, or the browser waits for ever.
- **A user's record only exists after their first purchase.** Every query for the user must expect `null`.
- **The code's "tokens" are the site's credits,** not OpenAI's tokens.
- **The webhook needs the raw body:** keep `bodyParser: false`.
- **The database's name is in the code,** six times: `client.db('blogstandard')`.
- **Renaming a file only in its letter case** needs `git mv` on Windows and macOS.
- **`new ObjectId(undefined)` makes a new random id.** It doesn't fail, so a missing id looks like "not found".
