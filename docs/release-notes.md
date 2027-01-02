# Release notes

What changed in Blog Standard, newest first, one entry per merged pull request. Pull requests that only changed documentation aren't
listed. The [maintenance plan](maintenance-plan.md) has what's next.

**Adding to them:** when a pull request is merged, add its entries under "Unreleased", in the section that fits (Before deploying,
Security, Added, Fixed, Changed), with a link to it. When a release goes to production, rename "Unreleased" to its version, date and
commit, and start a new "Unreleased" above it.

## Unreleased

### Before deploying

- Add the new callback address in Auth0, and two settings with new names: [move a site to Auth0 version 4](runbook.md#move-a-site-to-auth0-version-4) ([#13](https://github.com/jstoops/blog-standard/pull/13))
- In Stripe, set the webhook's events to `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded` ([runbook](runbook.md#set-up-stripes-webhook)).
  `payment_intent.succeeded` no longer adds tokens ([#5](https://github.com/jstoops/blog-standard/pull/5))
- Check that the host runs Node.js 22.24 or a newer 22, and that the database's server is MongoDB 4.4 or newer ([#10](https://github.com/jstoops/blog-standard/pull/10))

### Added

- CI on every push: lint, tests, build, a browser test, `npm audit` and CodeQL ([#7](https://github.com/jstoops/blog-standard/pull/7))
- A full refund in Stripe takes the 10 tokens back ([#5](https://github.com/jstoops/blog-standard/pull/5))
- The first automated tests: `npm test`, with a local MongoDB ([#5](https://github.com/jstoops/blog-standard/pull/5))

### Fixed

- One token gives one post, also with many requests at the same moment, and a post that can't be made gives the token back ([#5](https://github.com/jstoops/blog-standard/pull/5))
- Each payment for tokens counts exactly once, and other payments don't count ([#5](https://github.com/jstoops/blog-standard/pull/5))
- Generating without tokens, or with a topic that's empty or too long, gets an answer. So does anything but POST to the webhook ([#5](https://github.com/jstoops/blog-standard/pull/5))
- The server's log no longer gets profiles, posts or values from requests ([#8](https://github.com/jstoops/blog-standard/pull/8))
- Building the site no longer depends on Google's fonts, which made it fail at random ([#11](https://github.com/jstoops/blog-standard/pull/11))
- A webhook with a wrong signature is refused with 400 ([#5](https://github.com/jstoops/blog-standard/pull/5))
- Saved posts can be opened on Linux, also right after they're generated ([#4](https://github.com/jstoops/blog-standard/pull/4))

### Changed

- `@auth0/nextjs-auth0` 4, in place of 2. Signing in is now under `/auth/`, no longer `/api/auth/` ([#13](https://github.com/jstoops/blog-standard/pull/13), [#12](https://github.com/jstoops/blog-standard/pull/12))
- `mongodb` 8, in place of 4 ([#10](https://github.com/jstoops/blog-standard/pull/10))
- Next.js 15.5 and React 19, in place of Next.js 13 and React 18 ([#9](https://github.com/jstoops/blog-standard/pull/9))

## First version

Built 2025-03-05 to 2025-03-26, before changes went through pull requests. The last commit is `50c861d`.

- **Accounts:** sign up, in and out with Auth0
- **Posts:** generated with OpenAI from a topic and keywords, with a title and description for search engines; a list that loads more; delete
- **Tokens:** 10 at a time, bought with Stripe; one is taken for each post
- **Fixed on the way:** very large Font Awesome icons in production
