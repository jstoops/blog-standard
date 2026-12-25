# Next session

Where the work on Blog Standard stopped, what to do next, and what is still to be answered. Last updated 2026-12-24.

This page is short on purpose, and is **rewritten at the end of every session**. How to work on the code is in
[session-handoff.md](session-handoff.md), and the details of each task in the [maintenance plan](maintenance-plan.md).

**The repository is public.** Never describe a weakness here that isn't fixed. Those are in the maintainer's private
`security-advisory` repository, in `blog-standard/findings.md`.

## Start a session

Give the new session access to both repositories, `blog-standard` and `security-advisory`, and paste:

> Read `docs/next-session.md` and `docs/session-handoff.md` in `blog-standard`, and `README.md` and `blog-standard/findings.md` in the private
> `security-advisory` repository. Tell me which open questions block the first step, then start on it. Make one pull request for
> each area, and never describe an unfixed weakness in the public repository.

## Where it stopped

- These documents were written, from a review of the code. No code has changed since.
- Lint and build pass. There are no tests and no CI.
- The main functions were tried in a local copy, with stand-ins. Auth0, Stripe's page and OpenAI itself weren't.
- The [UAT script](uat-script.md) has never been done.

## Next steps

In this order, one pull request each:

1. **[Make saved posts open](maintenance-plan.md#1-make-saved-posts-open):** rename one file. It needs no answers first.
2. **Tokens and payments,** the first area of the [security fixes](maintenance-plan.md#3-security-review-and-fixes), with the [first tests](maintenance-plan.md#4-add-tests-and-ci) and a local MongoDB.
3. **CI,** with lint, tests, build and `npm audit`.
4. **[Packages](maintenance-plan.md#2-update-the-packages):** Next.js to 15.5 first, then one at a time.
5. **Input, cost and the rest** of the security fixes, with F-02 and F-03.
6. **[The other functionality issues](maintenance-plan.md#5-fix-the-functionality-issues),** then the UAT script.

At any time, as it only changes documents: **[tidy the original implementation plan](maintenance-plan.md#8-tidy-the-original-implementation-plan).** It may
also help to answer question 1 below.

## Open questions

For the maintainer. Write the answer in the document it belongs to, and remove the row here.

| # | Question | Suggested | Blocks |
|---|---|---|---|
| 1 | Is a copy of the site online, and where? Which is QA, and is there a production? |  | the runbook, releasing and the UAT script |
| 2 | Is this a product, or a portfolio project? | If only a portfolio: Stripe in test mode, and a small limit in OpenAI | how much of the plan to do |
| 3 | Is there any real user or payment data to keep? |  | step 2: whether balances need correcting |
| 4 | Take tokens back when a payment is refunded? | Yes, by hand at first | step 2 |

The other, less urgent ones are in the plan's [decisions](maintenance-plan.md#decisions-for-the-maintainer).

## Only the maintainer can do these

- The "Do now" list at the top of the private findings.
- The [settings checklist](security-review.md#4-settings-outside-the-code): the host, Auth0, OpenAI, Stripe, MongoDB and GitHub.
- Later, a ruleset on `main` that requires CI.

## Before ending a session

- Update the state of each task in the [maintenance plan](maintenance-plan.md#next-steps), and the
  [release notes](release-notes.md) for what was merged.
- Update the state of each finding in the private repository.
- Rewrite this page: where it stopped, the next steps, and the questions still open.
