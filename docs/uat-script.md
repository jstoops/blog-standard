# UAT script

A smoke test that a person does on the QA site before a release is approved. (UAT is user acceptance testing.) **No version goes to
production until this script is approved for that same version, on the QA site.** It covers what the site can't do without, and what
automated tests can't check: Auth0, Stripe, the AI itself, the hosted site, and other browsers and phones.

You don't need to know the code. Allow about 40 minutes, and do it in order: later steps use what earlier ones made.

It was written from the code on 2026-12-24 and hasn't been tried yet. It says what **should** happen, so some steps fail until the plan's
[known problems](maintenance-plan.md#6-fix-the-functionality-issues) are fixed.

**The repository is public.** Make a private copy of this page to fill in. Never put passwords, card numbers or accounts in it, or in a
screenshot.

## What only this script tests

| On the QA site | Needed for | Steps |
|---|---|---|
| Its MongoDB | Saving and reading everything | 6, 9, 11 to 14 |
| Auth0 | Signing up, in and out | 2, 16, 17 |
| Stripe's test mode, and its webhook | Buying tokens, and refunds | 4 to 6, 21 |
| OpenAI | A real post | 7, 8 |
| People with different accounts | That posts are private | 16 |
| Other browsers and phones | How it looks and works there | 18 to 20 |

## Details

| | |
|---|---|
| Date | |
| Tester | |
| Site address | |
| Version (commit) | |
| Main browser and version | |
| Phone, and its browser | |

## Before you start

Ask the maintainer for:

- [ ] the QA site's address, and confirmation that it runs the version being released, with Stripe in **test mode**
- [ ] confirmation that it has **its own database**, not production's

And have ready: two email addresses that haven't been used on the site, a second browser, and a phone.

**Rules:** only use the test site, and never a real card. Stripe's test card is `4242 4242 4242 4242`, with any future date and any CVC.

Tick **Pass** if everything under "What should happen" did, or **Fail** and note what you saw. **P1** marks a priority 1 step: if one fails, the
release isn't approved. Mark steps you couldn't do as Fail, and say why.

## 1. Sign up and buy tokens

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 1 | P1 | Open the site's address, starting with `http://` | It changes to `https://` with no warning. The home page shows a picture, the logo and **Begin** | ☐ | ☐ |
| 2 | P1 | Select **Begin**, and sign up with your first email | Auth0's page opens. Afterwards you're back on the site, signed in | ☐ | ☐ |
| 3 | P1 | Look at the page and the sidebar | The Token Topup page shows, not New post. The sidebar shows 0 tokens, your picture and your email | ☐ | ☐ |
| 4 |  | Select **Add tokens**. On Stripe's page, go back without paying | You're on the site again, still with 0 tokens | ☐ | ☐ |
| 5 | P1 | Select **Add tokens** again, and pay with the test card | Stripe's page shows the right price. The site then thanks you | ☐ | ☐ |
| 6 | P1 | Wait 10 seconds, then reload the page | The sidebar shows exactly 10 tokens | ☐ | ☐ |

## 2. Generate posts

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 7 | P1 | Select **New post**. Enter the topic `Caring for a cactus` and the keywords `cactus, watering`, and select **Generate** | "Generating..." shows | ☐ | ☐ |
| 8 | P1 | Wait up to 2 minutes | The new post opens by itself. It has a title, a description, both keywords, and a complete text about cactus care, with headings | ☐ | ☐ |
| 9 | P1 | Look at the sidebar | 9 tokens, and the new post at the top of the list | ☐ | ☐ |
| 10 | P1 | Reload the page | The same post shows | ☐ | ☐ |
| 11 |  | Generate 7 more posts, on any topics | Each opens when it's done. The sidebar then shows 2 tokens | ☐ | ☐ |

## 3. The list

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 12 | P1 | Reload the page | The newest posts are in the sidebar, newest first | ☐ | ☐ |
| 13 |  | Select **Load more posts** until it's gone | All 8 posts are listed, each once. Selecting the oldest opens it | ☐ | ☐ |
| 14 | P1 | Open one post, select **Delete post**, then **cancel**. Then delete it and confirm | Nothing happens after cancel. After confirming, New post shows, and the post is gone from the list, also after reloading | ☐ | ☐ |
| 15 |  | Change the end of a post's address to `abc` | A page says that it wasn't found | ☐ | ☐ |

## 4. Someone else

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 16 | P1 | Copy the address of a post. In the second browser, sign up with your second email, and open that address | The post doesn't show | ☐ | ☐ |
| 17 | P1 | In the first browser, select **Logout**, then open the post's address | You must sign in first. After signing in, the post opens | ☐ | ☐ |

## 5. Other browsers and a phone

In each: sign in, open a post, open New post, and go back. Nothing overlaps or is cut off, and every button works.

| # | P1 | Browser | What should happen | Pass | Fail | Not tested |
|---|---|---|---|---|---|---|
| 18 | P1 | Phone (Safari on an iPhone, or Chrome on Android) | all of it works | ☐ | ☐ | ☐ |
| 19 | | Safari on a Mac | all of it works | ☐ | ☐ | ☐ |
| 20 | | Firefox, and Edge | all of it works | ☐ | ☐ | ☐ |

## 6. A refund

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 21 | P1 | Note your tokens. Ask the maintainer to refund your payment in full in Stripe. Wait 10 seconds, then reload the page | 10 tokens fewer, or 0 if you had fewer than 10 | ☐ | ☐ |

## 7. Put things back

Do this even if steps failed.

| # | P1 | What to do | What should happen | Pass | Fail |
|---|---|---|---|---|---|
| 22 |  | Delete the posts you made, and sign out everywhere | The list is empty | ☐ | ☐ |
| 23 |  | Tell the maintainer which two accounts you made | They [delete them](runbook.md#delete-an-account) | ☐ | ☐ |

## Reporting a problem

Tell the maintainer, privately, as soon as a P1 step fails, and at the end for the rest. Don't open a GitHub issue: anyone can
read those, and the problem may be a security one. Say the step, what you did, what happened with the exact message, the time,
the page's address and the browser, with a screenshot.

| Step | What happened | Fixed, or accepted and why |
|---|---|---|
| | | |
| | | |

## Result

**Approved** only if every P1 step passed. After a failed P1 step is fixed, do the whole script again on the new version.

| | |
|---|---|
| Result (approved or not approved) | |
| P1 steps failed or not tested | |
| Approved by | |
| Date | |

The maintainer then adds a line to the [runbook's log](runbook.md#log), without any account's email.
