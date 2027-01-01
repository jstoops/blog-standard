# Specification

What Blog Standard is for, what it must do, and how each requirement is tested. Written from the code on 2026-12-24 (`50c861d`).

How the site fits together is in the [architecture](architecture.md), how it's run in the [runbook](runbook.md), and what's next in
the [maintenance plan](maintenance-plan.md).

**The repository is public.** Never write passwords, keys, database addresses or account emails here. A weakness that
isn't fixed yet goes in the maintainer's private security repository, never here, in a commit or in a pull request.

## Contents

- [The problem](#the-problem)
- [Out of scope](#out-of-scope)
- [How to read and change this](#how-to-read-and-change-this)
- [Business requirements](#business-requirements)
- [Functional requirements](#functional-requirements)
- [Non-functional requirements](#non-functional-requirements)
- [Traceability](#traceability)
- [Gaps](#gaps)

## The problem

Writing blog posts that search engines find takes time. Blog Standard writes a first version from a topic and some keywords, with a
title and description for search engines, and is paid for by the post.

| Who | What they need |
|---|---|
| **Writers** | a usable post in minutes, to know what it costs, and to find it again |
| **The maintainer** | to be paid for more than the AI costs, and to look after the site alone |

This was worked out from the code, and waits for the maintainer to [confirm it](maintenance-plan.md#decisions-for-the-maintainer).

## Out of scope

The site doesn't do these today:

- **Editing** a post, copying it with a button, exporting or publishing it.
- **Free tokens** to try it, other amounts of tokens, or subscriptions.
- **Refunds** on the site. They're made in Stripe, and a full one takes the tokens back (FR-14).
- **Admin pages.**
- **Choosing** the length, language, style or AI model.
- **Deleting an account** and its posts.

## How to read and change this

- **IDs** are `BR` for business, `FR` for functional and `NFR` for non-functional. An ID never changes and is never used again. For a
  requirement that's dropped, keep the row and say so.
- **Tested by:** "Tests" are the automated ones in [`tests/`](../tests). "UAT" is a step in the [UAT script](uat-script.md), which hasn't been done yet.
- **Gap** points to the problem in the [maintenance plan](maintenance-plan.md#6-fix-the-functionality-issues) (`F-..`), where the site
  doesn't meet the requirement.
- **A pull request that changes what the site does** changes this page too.

## Business requirements

| ID | Requirement |
|---|---|
| BR-01 | Writers get a complete post on their topic, and can find it later |
| BR-02 | Writers have an account that only they control |
| BR-03 | Writers can pay easily, and get exactly the tokens they paid for |
| BR-04 | The AI is only used for posts that are paid for, so that the site doesn't cost more than it earns |
| BR-05 | Writers and the site are protected from misuse of their data and accounts |
| BR-06 | One maintainer can change and release the site safely |
| BR-07 | The site is dependable, and easy to use on the devices people have |

## Functional requirements

### Accounts

| ID | Requirement | For | Tested by | Gap |
|---|---|---|---|---|
| FR-01 | Anyone can sign up, sign in and sign out through Auth0 | BR-02 | Tests, UAT 2, 17 | |
| FR-02 | Every page but the home page asks a visitor to sign in, and then opens the page they wanted | BR-02 | Tests, UAT 2 | |

### Tokens

| ID | Requirement | For | Tested by | Gap |
|---|---|---|---|---|
| FR-10 | The sidebar always shows how many tokens are left | BR-03 | UAT 3, 6, 9 | |
| FR-11 | A writer without tokens who opens New post is sent to the page to buy them | BR-04 | UAT 3 | |
| FR-12 | A writer can buy 10 tokens with a card on Stripe's page, and is told that it worked | BR-03 | UAT 5, 6 | F-09 |
| FR-13 | A writer who changes their mind on Stripe's page can go back | BR-03 | UAT 4 | F-09 |
| FR-14 | When a purchase is refunded in full, its 10 tokens are taken back, but never below 0 | BR-03, BR-04 | Tests, UAT 21 | |

### Generating

| ID | Requirement | For | Tested by | Gap |
|---|---|---|---|---|
| FR-20 | A topic and keywords, each of 1 to 80 characters, give a post in Markdown, a title and a description | BR-01 | Tests, UAT 7, 8 | |
| FR-21 | The page shows that it's working, and opens the post when it's done | BR-01 | Tests, UAT 7, 8 | |
| FR-22 | A post costs one token | BR-03, BR-04 | Tests, UAT 9 | |
| FR-23 | If a post can't be made, the writer is told why, keeps the token and what they typed | BR-03, BR-07 | Tests, for the token only | F-03 |
| FR-24 | A post that the AI has written isn't lost when a later step fails | BR-01 | None | F-10 |

### Posts

| ID | Requirement | For | Tested by | Gap |
|---|---|---|---|---|
| FR-30 | A post's page shows its title, description, keywords and text | BR-01 | Tests, UAT 8, 10 | F-06 |
| FR-31 | The sidebar lists the writer's posts, newest first, and loads more on request | BR-01 | UAT 12, 13 | F-04, F-05 |
| FR-32 | A writer can delete a post, after confirming | BR-01 | Tests, UAT 14 | F-02 |
| FR-33 | Writers only see and delete their own posts | BR-05 | UAT 16 | |

## Non-functional requirements

### Security

What the site **must** do. Whether each is met isn't stated here, whichever it is: that's for the
[security review](security-review.md), which isn't finished. The tests for them are
[tasks 2](maintenance-plan.md#2-fix-tokens-and-payments-with-the-first-tests) and [5 of the plan](maintenance-plan.md#5-finish-the-security-fixes).

| ID | Requirement | For |
|---|---|---|
| NFR-01 | Every page and route checks for itself who is asking, and what is theirs | BR-05 |
| NFR-02 | A post is only made for a token that was available, and a token is used once, whatever arrives at the same moment | BR-04 |
| NFR-03 | Tokens are only added for a completed payment, for this site's product, once per payment | BR-03, BR-04 |
| NFR-04 | Input is checked on the server: type and length | BR-04, BR-05 |
| NFR-05 | What one account can cost in a period has a limit | BR-04 |
| NFR-06 | The browser gets only the data the page needs, and no details of unexpected errors. Logs hold no personal data | BR-05 |
| NFR-07 | Text from the AI is never run as code | BR-05 |
| NFR-08 | Pages send security headers, and paying and signing in only lead back to the site's own pages | BR-05 |
| NFR-09 | Code, packages, secrets and settings are reviewed before a release, and no secret is in the repository | BR-05, BR-06 |

### Reliability and ease of use

| ID | Requirement | For | Tested by | Gap |
|---|---|---|---|---|
| NFR-20 | Every request gets an answer | BR-07 | None | F-02 |
| NFR-21 | When something fails, the page says so in plain words | BR-07 | None | F-03 |
| NFR-22 | An address that isn't valid shows "not found", not an error | BR-07 | UAT 15 | F-06 |
| NFR-23 | The site works in Chrome, Edge, Firefox and Safari, on a computer and a phone | BR-07 | UAT 18 to 20 | F-08 |
| NFR-24 | People who use a screen reader or only a keyboard can use the site | BR-07 | **Not tested** | "Load more posts" can't be reached with the keyboard |
| NFR-25 | Accounts, balances and posts can be restored after a failure | BR-07 | **Not tested.** No target yet | |

### Maintenance

| ID | Requirement | For | How | Gap |
|---|---|---|---|---|
| NFR-40 | A change can only be merged when lint, tests and build pass | BR-06 | CI | The ruleset that requires it ([task 3](maintenance-plan.md#3-add-ci)) |
| NFR-41 | A release is checked first against real services, and by a person | BR-06 | [Releasing](runbook.md#releasing) | |
| NFR-42 | The packages and Node.js are supported versions without known weaknesses | BR-05, BR-06 | [Monthly package run](maintenance-plan.md#keep-the-packages-up-to-date) | [Task 4](maintenance-plan.md#4-update-the-packages) |
| NFR-43 | Everything that differs between environments is a setting, not code | BR-06 | [Settings](runbook.md#settings) | F-07 |

## Traceability

| Business requirement | Functional | Non-functional |
|---|---|---|
| BR-01 | FR-20, FR-21, FR-24, FR-30 to FR-32 | |
| BR-02 | FR-01, FR-02 | |
| BR-03 | FR-10, FR-12 to FR-14, FR-22, FR-23 | NFR-03 |
| BR-04 | FR-11, FR-14, FR-22 | NFR-02 to NFR-05 |
| BR-05 | FR-33 | NFR-01, NFR-04, NFR-06 to NFR-09, NFR-42 |
| BR-06 | | NFR-09, NFR-40 to NFR-43 |
| BR-07 | FR-23 | NFR-20 to NFR-25 |

## Gaps

Automated tests cover the token balance (FR-14, FR-22, part of FR-23, NFR-02 and NFR-03), and generating, opening and deleting a post when nothing
goes wrong (FR-20, FR-21, FR-30 and FR-32). Signing in and out (FR-01 and FR-02) is tested with a stand-in for Auth0. FR-23, FR-24, NFR-20, NFR-21, NFR-24 and NFR-25 aren't in the UAT script either.

What the site does wrong is in the Gap columns above, and the order to fix it in the [maintenance plan](maintenance-plan.md#next-steps).
Update this page as each one closes.
