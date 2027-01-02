# Maintenance plan

How Blog Standard is to be tested, secured and fixed, and what to do next. What has been done is in the
[release notes](release-notes.md), and how to release and run the site in the [runbook](runbook.md). For the practical details needed
to pick the work up in a new session, see [session-handoff.md](session-handoff.md).

**The repository is public.** Never write passwords, keys, database addresses or account emails here. A weakness that
isn't fixed yet goes in the maintainer's private security repository, never here, in a commit or in a pull request.

## Where things stand

Checked 2026-12-24 on `50c861d`, with Node.js 22.

| Check | Result |
|---|---|
| Automated tests | tokens and payments, since [task 2](#2-fix-tokens-and-payments-with-the-first-tests), and browser tests, since [task 3](#3-add-ci) |
| Lint (`npm run lint`) | clean |
| Build (`npm run build`) | works. It doesn't need a database or the services, only `MONGODB_URI` set |
| Packages (`npm audit`) | not clean: [task 4](#4-update-the-packages) |
| CI | since [task 3](#3-add-ci) |
| Main functions, by hand | tried in a throwaway copy with a local MongoDB and a stand-in for OpenAI. Auth0, Stripe's page and OpenAI itself weren't tried |

**The most important problem that isn't about security:** when a post can't be made, the page waits for ever
and doesn't say why (F-02, F-03).

## Approach

The same loop for every area:

1. **Read the code first, then write tests for what it *should* do,** not for what it does now.
2. **Prove each test catches its bug.** Run it against the old code and see it fail, then apply the fix.
3. **Fix the smallest thing that makes the test pass.** List anything else found as a follow-up.
4. **One pull request per area,** which says what changed, which bugs were found, how the tests were checked, and any change
   in behaviour.

Principles behind the fixes:

- **Each post costs real money.** The balance must be right after every request, also a failed one.
- **Every API route checks for itself** who is asking, what they may do, and that the input is what it expects.
- **Every request gets an answer,** also when it's refused.
- **Say what went wrong.** A failed action shows a message in plain words.

## Next steps

In priority order.

| # | Task | State |
|---|---|---|
| 1 | [Make saved posts open](#1-make-saved-posts-open) | done 2026-12-25 |
| 2 | [Fix tokens and payments, with the first tests](#2-fix-tokens-and-payments-with-the-first-tests) | done 2026-12-25 |
| 3 | [Add CI](#3-add-ci) | done 2026-12-31, except the maintainer's ruleset |
| 4 | [Update the packages](#4-update-the-packages) | started 2026-12-31: Next.js 15.5, React 19, `mongodb` 8 and Auth0 4 done |
| 5 | [Finish the security fixes](#5-finish-the-security-fixes) | code reviewed 2026-12-24; fixes and tests to do |
| 6 | [Fix the functionality issues](#6-fix-the-functionality-issues) | to do; F-01 is fixed, and F-02 and F-03 are in task 5 |
| 7 | [Do the UAT script once](#7-do-the-uat-script-once) | to do; required before production |
| 8 | [Clean up](#8-clean-up) | to do |
| 9 | [Tidy the original implementation plan](#9-tidy-the-original-implementation-plan) | to do; documents only, so it can be done at any time |

### 1. Make saved posts open

**Done 2026-12-25.** The page's file was `pages/post/[postid].js`, but the code reads `params.postId`, with a capital I. On Windows and macOS this can go
unnoticed, because a file renamed only in its letter case may not be renamed in Git. On Linux, which hosts use, every post's page
sent the writer back to New post, also right after it was made and paid for.

It was renamed to `[postId].js`. The old and new builds were compared on Linux, with a local MongoDB and a made-up session. In the old one no
post opened. In the new one the newest and an older post opened, also from the sidebar, a post could be deleted, and another writer's post
still didn't open. The browser test of [task 3](#3-add-ci) covers it now.

### 2. Fix tokens and payments, with the first tests

**Done 2026-12-25.** Every change to a balance is now in [`lib/tokens.js`](../lib/tokens.js), and why it works as it does is in the
[decision log](architecture.md#design-decision-log), DD-09 to DD-13. The code was reviewed on 2026-12-24. **What was found is with the
maintainer, not here.** Once each fix is deployed, list it in [security-review.md](security-review.md).

What the tests show. They were checked against the old way of generating a post, and against copies of the new code with one protection taken
out at a time: each made at least one test fail.

| Area | What the tests must show |
|---|---|
| Tokens | The right balance after each post, each failure, and many requests at the same moment |
| Payments | Tokens added once for each completed payment for this product, and for nothing else |
| Refunds | A full refund takes the tokens back once, never below 0, whichever message arrives first |

The tests in [`tests/`](../tests) call the API routes with stand-ins for Auth0, OpenAI and the requests to Stripe, and with a real local MongoDB. They
read its address from `TEST_MONGODB_URI`, and refuse to start if it isn't local. Add the tests of the later tasks to them, also for
`postsContext`.

What needs tests, in all the tasks:

| Priority | Functionality | Tested now | Task |
|---|---|---|---|
| 1 | Taking and adding tokens | Yes | 2 |
| 1 | Who may see and delete a post | Nothing | 5 |
| 2 | Generating, and every way it can fail | What it does to the balance, and that it works in a browser | 5 |
| 3 | The sidebar's list | Nothing | 6 |

### 3. Add CI

**Done 2026-12-31,** except the ruleset. Like the [prostore](https://github.com/jstoops/prostore) project's, on every push and pull request:

| Check | What it does |
|---|---|
| Lint | `npm run lint` |
| Tests | `npm test`, with a MongoDB service |
| Build and browser test | `npm run build`, then `npm run test:e2e`: a signed-in writer generates a post, opens it, opens it again from the list, and deletes it. Another signs in, comes back to the page they wanted, and signs out. Auth0's routes that the site doesn't use must be off. On Linux, with stand-ins for OpenAI and Auth0. It fails if F-01 comes back |
| Packages | `npm audit`. It only warns until [task 4](#4-update-the-packages) is done. Then make it fail, in `.github/workflows/ci.yml` |
| Analyze (CodeQL) | Looks for security problems, on pull requests, `main` and weekly |

**Done 2027-01-02, by the maintainer:** a ruleset on `main` that requires Lint, Tests, Build and browser test, and both Analyze checks. Not Packages: a new
finding there can appear without a change here.

### 4. Update the packages

The packages are from early 2023 or before. Do it in this order, one pull request each, and try the site after each:

| Package | Now → latest | Note |
|---|---|---|
| `next`, `eslint-config-next`, `react`, `react-dom` | 13.1 → 15.5, 18.2 → 19.3 | **Done 2026-12-31.** `@next/font` and `sharp` are gone, as Next.js has its own. Font Awesome's React package went to 0.2.6, which React 19 needs, and `eslint` to 8.57 |
| `mongodb` | 4.13 → 8.0 | **Done 2026-12-31.** It needs Node.js 22.24 and a MongoDB server of version 4.4 or newer. `findOneAndUpdate` now gives the record itself. An id of 12 characters or a number is now refused like other invalid ids: see F-02 and F-06 |
| `@auth0/nextjs-auth0` | 2.2 → 4.35 | **Done 2027-01-02,** with version 3.8 in between. Routes moved from `/api/auth/...` to `/auth/...`, and two settings have new names ([runbook](runbook.md#move-a-site-to-auth0-version-4)). The build warns about `useContext` and `dpopUtils.js`: that's code in the package that this site doesn't use |
| `openai` | 3.2 → 7.82 | Rewritten in version 4: `new OpenAI()` and `chat.completions.create`. Drops `axios`. It reads `OPENAI_BASE_URL` by itself |
| `stripe` | 11 → 23 | The API version changes. Needs a test payment |
| `next`, `eslint-config-next` | 15.5 → 16.5 | Auth0 4 allows it. `middleware.js` becomes `proxy.js`. `next lint` is gone in 16: run ESLint itself, with its new kind of settings file, in the same pull request |
| `tailwindcss`, Font Awesome | see `npm outdated` | Last |

`micro-cors` and `@webdeveducation/next-verify-stripe` can go: a webhook needs no CORS, and Stripe's own `constructEvent` does the check.
Nothing uses `numeral`.

`engines` in `package.json` says Node.js 22.24 or a newer 22, for CI too. Move it to the newest version with long-term support.

### 5. Finish the security fixes

As in [task 2](#2-fix-tokens-and-payments-with-the-first-tests), what was found is with the maintainer, and each area is done when its tests
pass, and fail without the change. Start with input and cost, and fix F-02 and F-03 from [task 6](#6-fix-the-functionality-issues) with it:

| Area | What the tests must show |
|---|---|
| Input and cost | Only text of the right length is accepted, and one account's use is limited |
| Who may do what | For **every** page and route: a visitor, a writer and another writer each get exactly what the [specification](specification.md#security) says |
| Data sent to the browser and the logs | Only what's needed, and general messages for unexpected errors |
| Browser protections | Security headers, and where paying and signing in may lead |

Then finish the parts that aren't code: secrets, settings and decisions, in [security-review.md](security-review.md).

### 6. Fix the functionality issues

Found 2026-12-24. "Seen" means it was reproduced in a running copy on Linux, with a local MongoDB and a stand-in for OpenAI. "Read" means it
was found in the code and still needs reproducing.

| ID | Problem | How it was found | Fix |
|---|---|---|---|
| F-01 | A saved post can't be opened on Linux: its page goes back to New post | Seen | Fixed in [task 1](#1-make-saved-posts-open) |
| F-02 | A request that is refused never gets an answer: `getPosts` for someone who hasn't bought tokens, and `deletePost` with an id that isn't valid. Generating and the webhook were fixed in task 2 | Seen | `res.status(...).json(...)`, not `res.status(...)` alone, and answer in every `catch` |
| F-03 | When a post can't be made, the page stays on "Generating..." for ever, and what was typed is lost | Seen | Stop it when there's no `postId`, and show the message |
| F-04 | "Load more posts" does nothing for a writer without posts, and logs an error: it reads the last post of an empty list | Seen | Hide it when the list is empty |
| F-05 | Opening a post that isn't one of the 2 newest loads **all** newer posts, with their full text: the date to load from is never set | Seen | Return `postCreated` from the page. In `getPosts`, only return the id, topic and date |
| F-06 | A post's address that isn't valid, or opened by someone who hasn't bought tokens, shows an error page | Seen, with F-01 fixed | Check the id and the user first, then `notFound` |
| F-07 | `STRIPE_PRODUCT_PRICE_ID` is needed to sell tokens, but isn't in `.env.local.sample`. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is there, and nothing uses it | Read | Correct the sample |
| F-08 | On a phone, the sidebar takes 300 of 390 pixels, and the page has the rest | Seen | Make it a menu on small screens |
| F-09 | Stripe's page has no way back to the site, as `cancel_url` isn't set. The thank-you page doesn't say how many tokens were bought | Read | Set it. Say that 10 tokens are on their way |
| F-10 | If the title and description fail, the post that was already written is thrown away | Read | Ask for all three in one request, or save the post first |
| F-11 | A profile picture that isn't from Gravatar or Google stops every signed-in page from showing, because Next.js refuses other hosts | Read | Show the initial for other hosts, or `unoptimized` |
| F-12 | A webhook with a wrong signature is refused with 500, not 400 | Seen | Fixed in [task 2](#2-fix-tokens-and-payments-with-the-first-tests) |

### 7. Do the UAT script once

[uat-script.md](uat-script.md) was written from the code and hasn't been tried. Do it on a QA site (see the
[runbook](runbook.md#environments)), and correct any step that isn't clear.

### 8. Clean up

- Delete `pages/api/hello.js`, the example route.
- Remove the last `console.log` lines from the pages and routes. Those with a user's details or values from a request are gone.
- `success.js` has a `handleClick` that nothing calls. `post/new.js` imports `faL` and Next.js's internal `redirect` without using them.
- `className='resize=none ...'` on the New post form should be `resize-none`.
- Rename the package: it's still `nextjs-openai-starter`.

### 9. Tidy the original implementation plan

[implementation-plan.md](implementation-plan.md) has the maintainer's notes from building the site in 2025. It's the only record of how, and
partly why, it was built that way. One pull request, without code changes:

1. **Fix the Markdown.** One title, real headings (`# Heading`, not `#Heading`), nested lists, code blocks with a language, links with a
   text, and the typing errors. Say at the top that it's a record of the original build, not instructions for today.
2. **Make the build steps concise.** Keep the order and what was done at each step. Link to the code instead of copying it, and to the
   [runbook](runbook.md#set-up-a-new-site) for setting up Auth0, Stripe and the webhook. Before a step or a problem's fix is cut,
   check that the runbook has it, and add it there if not.
3. **Correct what doesn't match the code,** such as `OPEN_API_KEY` (it's `OPENAI_API_KEY`), and `http://` for the Auth0 tenant (it needs `https://`).
4. **Move the reasoning** to the document it belongs to, before shortening the text it comes from:

| In the notes | Use it for |
|---|---|
| The AI model must support JSON mode, which gives the title and description | The why of DD-06 in the [decision log](architecture.md#design-decision-log), and FR-20 in the [specification](specification.md#generating) |
| Triple hyphens stop a topic from changing the instructions | DD-07: name the notes as the source. The README has this by mistake under React Markdown: correct it there |
| The user's id goes with the payment, so that the webhook knows who paid | DD-05, and FR-12 |
| Each page can choose its layout, which gets the page's data | A new decision |
| Font Awesome's styles are loaded first, or the icons are very large for a moment | A new decision |
| 10 tokens, as a one-time purchase for 9 US dollars | FR-12, once the maintainer confirms the price |
| A hard limit on what OpenAI may cost | NFR-05, and the runbook |
| Hosted on DigitalOcean's App Platform, from GitHub's `main` | [Decision 1](#decisions-for-the-maintainer), then the [physical architecture](architecture.md#physical-architecture) and the runbook. Ask first whether it's still so |

Only use a reason that the notes give. Where they only say what was done, "Not recorded" stays. Requirements and decisions keep their IDs,
and new ones get the next number.

**Done when** the page shows correctly on GitHub, every link works, and each row above is in its document or was turned down with a reason.

## Security review before any release

Review all the code before the next release, and for later ones what changed since. Check it against the latest edition of each:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)

Look hardest at tokens and payments, what reaches the AI and what it costs, who can see which posts, and what is sent to the browser.

**Record the result** in [security-review.md](security-review.md). Critical and high findings block the release. Give each of the others a
decision: fix it by a date, or accept it and say why.

## Regular maintenance

### Keep the packages up to date

**Monthly, and before each release.** Each run is its own pull request.

- **Security patches:** `npm audit`, and GitHub's Dependabot alerts.
- **Versions:** `npm outdated`. Take minor and patch updates. Give each new major version its own pull request.
- **The AI model:** `gpt-4o-mini` is written in `generatePost.js`. Check OpenAI's list of models that are being withdrawn.
- **Afterwards:** lint, tests, build, and the UAT steps for the service that the package talks to.

### Check the costs and balances

**Monthly.** See [the runbook](runbook.md#check-the-costs-and-balances).

### Check the database's indexes

**Whenever a change adds a query.** The code only makes the unique one on `users` by `auth0Id`. The queries also need `posts` by
`userId` and `created`. How is in the
[runbook](runbook.md#add-the-indexes).

## Decisions for the maintainer

When one is decided, move the answer to the document it belongs to.

| # | Decision | Suggested | Needed for |
|---|---|---|---|
| 1 | Is a copy of the site online, and where? Which one is QA? There is no production: the site is in development and was never released | The [original notes](implementation-plan.md) say DigitalOcean's App Platform: is it still there? | the [runbook](runbook.md#environments) and [architecture](architecture.md#physical-architecture), releasing and [task 7](#7-do-the-uat-script-once) |
| 2 | Is this a product, or a portfolio project? | If only a portfolio: Stripe in test mode, and a small limit in OpenAI | how much of this plan to do |
| 4 | Are the problem and business requirements in the [specification](specification.md) right? They were worked out from the code | | the specification |
| 5 | How long are accounts and posts kept, and how does a writer get or delete theirs? | | a release |
