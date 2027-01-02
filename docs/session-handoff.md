# Session handoff

Where the work on Blog Standard stopped, what to do next, and practical notes for picking it up in a new session. Last updated 2027-01-02.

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
| [2. Tokens and payments, with the first tests](maintenance-plan.md#2-fix-tokens-and-payments-with-the-first-tests) | merged, [#5](https://github.com/jstoops/blog-standard/pull/5) |
| [3. Add CI](maintenance-plan.md#3-add-ci) | merged, [#7](https://github.com/jstoops/blog-standard/pull/7). The ruleset on `main` requires its checks |
| [4. Update the packages](maintenance-plan.md#4-update-the-packages) | **started.** Next.js 15.5 and React 19: merged, [#9](https://github.com/jstoops/blog-standard/pull/9). `mongodb` 8: merged, [#10](https://github.com/jstoops/blog-standard/pull/10). Fonts in the repository, so that builds don't fail at random: merged, [#11](https://github.com/jstoops/blog-standard/pull/11). `@auth0/nextjs-auth0` 3: merged, [#12](https://github.com/jstoops/blog-standard/pull/12). Version 4: done, in a pull request: [#13](https://github.com/jstoops/blog-standard/pull/13). `openai` is next |

- Lint, the 45 tests, the build and the 4 browser tests pass.
- **Not tried yet:** Auth0, Stripe's own page and events, and a real answer from OpenAI. They were replaced with stand-ins, and the
  [UAT script](uat-script.md) has never been done.
- The site is in development and was never released, so there is no user or payment data to protect.

## What to do next

1. **[Packages](maintenance-plan.md#4-update-the-packages),** one pull request each, in the plan's order: `openai` is next. No decision blocks it.
2. **Then the rest of the plan,** in its order.

**Only the maintainer can do these:**

- The "Do now" list at the top of the private findings.
- Set the findings that task 2 fixed to "Merged" in the private repository, with #5. The session that fixed them could only read it. A session
  that may write to it can do this first.
- [Move each site, and `.env.local`, to Auth0 version 4](runbook.md#move-a-site-to-auth0-version-4): a new callback address and two settings.
- Set the new [webhook events](runbook.md#set-up-stripes-webhook) in Stripe, before the version with task 2 is used.
- Answer the [decisions](maintenance-plan.md#decisions-for-the-maintainer). 1 and 2, where the site is hosted and what it's for, affect the most.
- Go through [the settings](security-review.md#4-settings-outside-the-code): the host, Auth0, OpenAI, Stripe, MongoDB and GitHub.

## Workflow

The same as the maintainer's other sites:

- **One area per pull request,** on its own branch from the latest `main`. Open it as soon as the change is ready, without
  asking. The maintainer reviews and merges.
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
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm run test:e2e   # the browser test, on the built site: build first
npm start                         # the built site
```

## In a cloud session

- **Auth0, Stripe and OpenAI may be blocked,** and no hosted database can be reached. Never ask for its address in the chat.
- **To run the real site,** use a **throwaway copy** with a local MongoDB (see below), and:
  - a made-up session: `generateSessionCookie` from `@auth0/nextjs-auth0/testing`, with the same `AUTH0_SECRET`, sent as the cookie `__session`
  - a small local server in place of OpenAI: `tests/e2e/fake-openai.mjs`, with `OPENAI_BASE_URL` set to it
  - a stand-in for Auth0, to really sign in: `tests/e2e/fake-auth0.mjs`, set up as in `playwright.config.mjs`
  - signed webhooks: `stripe.webhooks.generateTestHeaderString`

  This is how the "Seen" problems in the plan were reproduced.
- **A local MongoDB,** for `npm test` too. Get `micromamba` from its GitHub releases, and then, in a folder outside the repository:

  ```bash
  ./micromamba create -y -p ./env -c conda-forge --override-channels mongodb
  mkdir db && ./env/bin/mongod --dbpath ./db --port 27017 --bind_ip 127.0.0.1
  ```
- **The browser test** needs the browser of its own Playwright version. `npx playwright install` may be blocked: cloud sessions have the browser
  for 1.63.0, which `package.json` asks for.
- **Work on Linux,** or a file name in the wrong letter case, like F-01, may not show.

## Gotchas

- **`res.status(403)` alone doesn't answer.** It needs `.json()` or `.end()`, or the browser waits for ever.
- **A user's record only exists after their first purchase.** Every query for the user must expect `null`.
- **The code's "tokens" are the site's credits,** not OpenAI's tokens.
- **The webhook needs the raw body:** keep `bodyParser: false`.
- **The database's name is in the code,** six times: `client.db('blogstandard')`.
- **Only change a balance in `lib/tokens.js`,** in one update. Reading it first and writing it later lets two requests use the same token.
- **Compare the old and new site** after a package update: build both, and look at the same pages with the same data. The automated tests don't see
  how a page looks.
- **Never log a value from a request,** or a user's details. CodeQL reports the first, and `tests/logs.test.js` checks two of the routes.
- **Renaming a file only in its letter case** needs `git mv` on Windows and macOS.
- **`new ObjectId(undefined)` makes a new random id.** It doesn't fail, so a missing id looks like "not found".

## Before ending a session

- Update the state of each task in the [maintenance plan](maintenance-plan.md#next-steps), and the
  [release notes](release-notes.md) for what was merged.
- Move each decision that was answered to the document it belongs to.
- Update the state of each finding in the private repository.
- Rewrite "Where it stopped" and "What to do next" on this page, and correct the rest where it changed.
