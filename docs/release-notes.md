# Release notes

What changed in Blog Standard, newest first, one entry per merged pull request. Pull requests that only changed documentation aren't
listed. The [maintenance plan](maintenance-plan.md) has what's next.

**Adding to them:** when a pull request is merged, add its entries under "Unreleased", in the section that fits (Before deploying,
Security, Added, Fixed, Changed), with a link to it. When a release goes to production, rename "Unreleased" to its version, date and
commit, and start a new "Unreleased" above it.

## Unreleased

### Before deploying

- In Stripe, set the webhook's events to `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded` ([runbook](runbook.md#set-up-stripes-webhook)).
  `payment_intent.succeeded` no longer adds tokens.

### Added

- A full refund in Stripe takes the 10 tokens back
- The first automated tests: `npm test`, with a local MongoDB

### Fixed

- One token gives one post, also with many requests at the same moment, and a post that can't be made gives the token back
- Each payment for tokens counts exactly once, and other payments don't count
- Generating without tokens, or with a topic that's empty or too long, gets an answer. So does anything but POST to the webhook
- A webhook with a wrong signature is refused with 400
- Saved posts can be opened on Linux, also right after they're generated ([#4](https://github.com/jstoops/blog-standard/pull/4))

## First version

Built 2025-03-05 to 2025-03-26, before changes went through pull requests. The last commit is `50c861d`.

- **Accounts:** sign up, in and out with Auth0
- **Posts:** generated with OpenAI from a topic and keywords, with a title and description for search engines; a list that loads more; delete
- **Tokens:** 10 at a time, bought with Stripe; one is taken for each post
- **Fixed on the way:** very large Font Awesome icons in production
