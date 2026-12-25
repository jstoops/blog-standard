# Session handoff

Where the work on Blog Standard stopped, what to do next, and practical notes for picking it up in a new session. Last updated 2026-12-25.

The details of each task are in the [maintenance plan](maintenance-plan.md). Releasing, tasks and common problems are in the
[runbook](runbook.md).

**The repository is public.** Never describe a weakness here that isn't fixed. Those are in the maintainer's private
`security-advisory` repository, in `blog-standard/findings.md`.

## Start a session

Give the new session access to both repositories, `blog-standard` and `security-advisory`, and paste:

> Read `docs/session-handoff.md` and `docs/maintenance-plan.md` in `blog-standard`, and `README.md` and `blog-standard/findings.md` in the
> private `security-advisory` repository. Tell me which open decisions block the first step, then start on it. Make one pull request
> for each area, and never describe an unfixed weakness in the public repository.

## Where it stopped

| Task | State |
|---|---|
| [1. Make saved posts open](maintenance-plan.md#1-make-saved-posts-open) | merged, [#4](https://github.com/jstoops/blog-standard/pull/4) |
| [2. Tokens and payments, with the first tests](maintenance-plan.md#2-fix-tokens-and-payments-with-the-first-tests) | done, in a pull request: [#5](https://github.com/jstoops/blog-standard/pull/5). Check whether it's merged |
| [3. Add CI](maintenance-plan.md#3-add-ci) | **next,** not started |

- Lint, the 43 tests and the build pass. There is no CI.
- **Not tried yet:** Auth0, Stripe's own page and events, and a real answer from OpenAI. They were replaced with stand-ins, and the
  [UAT script](uat-script.md) has never been done.
- The site is in development and was never released, so there is no user or payment data to protect.

## What to do next

1. **If task 2 isn't merged,** ask the maintainer. Task 3 needs its tests, so don't start from a `main` without them.
2. **[CI](maintenance-plan.md#3-add-ci).** No decision blocks it. It needs a MongoDB service, with its address in `TEST_MONGODB_URI`, and `MONGODB_URI` set
   for the build. `npm audit` can only report until the packages are updated.
3. **[Packages](maintenance-plan.md#4-update-the-packages),** then the rest of the plan, in its order.

**Only the maintainer can do these:**

- The "Do now" list at the top of the private findings.
- Once task 2 is merged, set its findings to "Merged" in the private repository. The session that fixed them could only read it.
- Set the new [webhook events](runbook.md#set-up-stripes-webhook) in Stripe, before the version with task 2 is used.
- Answer the [decisions](maintenance-plan.md#decisions-for-the-maintainer). 1 and 2, where the site is hosted and what it's for, affect the most.
- Go through [the settings](security-review.md#4-settings-outside-the-code): the host, Auth0, OpenAI, Stripe, MongoDB and GitHub.
- Later, a ruleset on `main` that requires CI.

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
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test   # only a MongoDB on this computer; makes and deletes databases of its own
npm run build                     # needs MONGODB_URI set to anything
npm start                         # the built site
```

## In a cloud session

- **Auth0, Stripe and OpenAI may be blocked,** and no hosted database can be reached. Never ask for its address in the chat.
- **To run the real site,** use a **throwaway copy** with a local MongoDB (see below), and:
  - a made-up session: `generateSessionCookie` from `@auth0/nextjs-auth0/testing`, with the same `AUTH0_SECRET`, sent as the cookie `appSession`
  - a small local server in place of OpenAI: set `basePath` in `new Configuration(...)` to it
  - signed webhooks: `stripe.webhooks.generateTestHeaderString`

  This is how the "Seen" problems in the plan were reproduced.
- **A local MongoDB,** for `npm test` too. Get `micromamba` from its GitHub releases, and then, in a folder outside the repository:

  ```bash
  ./micromamba create -y -p ./env -c conda-forge --override-channels mongodb
  mkdir db && ./env/bin/mongod --dbpath ./db --port 27017 --bind_ip 127.0.0.1
  ```
- **Work on Linux,** or a file name in the wrong letter case, like F-01, may not show.

## Gotchas

- **`res.status(403)` alone doesn't answer.** It needs `.json()` or `.end()`, or the browser waits for ever.
- **A user's record only exists after their first purchase.** Every query for the user must expect `null`.
- **The code's "tokens" are the site's credits,** not OpenAI's tokens.
- **The webhook needs the raw body:** keep `bodyParser: false`.
- **The database's name is in the code,** six times: `client.db('blogstandard')`.
- **Only change a balance in `lib/tokens.js`,** in one update. Reading it first and writing it later lets two requests use the same token.
- **`findOneAndUpdate` gives `{ value }` in this version of `mongodb`,** and the record itself from version 6. `takeToken` depends on it, and its
  tests show it.
- **Renaming a file only in its letter case** needs `git mv` on Windows and macOS.
- **`new ObjectId(undefined)` makes a new random id.** It doesn't fail, so a missing id looks like "not found".

## Before ending a session

- Update the state of each task in the [maintenance plan](maintenance-plan.md#next-steps), and the
  [release notes](release-notes.md) for what was merged.
- Move each decision that was answered to the document it belongs to.
- Update the state of each finding in the private repository.
- Rewrite "Where it stopped" and "What to do next" on this page, and correct the rest where it changed.
