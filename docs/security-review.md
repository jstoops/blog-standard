# Security review

The record of each security review of Blog Standard: what was checked, when, on which commit, by whom, and what was fixed, so that the
next review can repeat it. What a review covers is in
[Security review before any release](maintenance-plan.md#security-review-before-any-release) in the maintenance plan.

**The repository is public.** Never write passwords, keys, database addresses or account emails here. A weakness that
isn't fixed yet goes in the maintainer's private security repository, never here, in a commit or in a pull request. List it here once it's fixed.

## Reviews

| Started | Finished | Commit | Reviewer | Scope | Result |
|---|---|---|---|---|---|
| 2026-12-24 | | `50c861d` | a Claude Code session, for jstoops | first review: code, packages and secrets | in progress |

## First review

| Part | Status |
|---|---|
| [1. The code](#1-the-code) | read 2026-12-24; findings given to the maintainer privately; fixes to do |
| [2. Packages and versions](#2-packages-and-versions) | checked 2026-12-24; updates to do |
| [3. Secrets](#3-secrets) | history searched 2026-12-24: none found |
| [4. Settings outside the code](#4-settings-outside-the-code) | to do: jstoops |
| [5. Decisions](#5-decisions) | to do: jstoops |

### 1. The code

All the pages, API routes, sign-in, webhook and database code was read, and most of it was tried in a throwaway copy with a local MongoDB, a
stand-in for OpenAI and made-up sessions. No hosted site was touched.

What the review covered, and what each fix must prove, is in the tables in
[tasks 2](maintenance-plan.md#2-fix-tokens-and-payments-with-the-first-tests) and [5 of the plan](maintenance-plan.md#5-finish-the-security-fixes).

**Findings fixed:** none yet. Add each here with its pull request once it's merged and deployed.

### 2. Packages and versions

`npm audit` isn't clean on 2026-12-24. The updates are [task 4 of the plan](maintenance-plan.md#4-update-the-packages).

### 3. Secrets

**The Git history has no secrets that the search below could find.** All 18 commits on `main` were searched on 2026-12-24.
The only file like `.env` ever committed is `.env.local.sample`, whose values are empty.

**To repeat it:**

```bash
# Files like .env ever committed
git log --all --format='%h %ad' --date=short --name-status -- '.env' '*.env' '.env.*'

# Lines ever added that look like secrets
git log --all -p --format='COMMIT %h' \
  -G'(sk_live|sk_test|sk-[A-Za-z0-9]|whsec_|mongodb(\+srv)?://|GOCSPX|AIza|SECRET *=|TOKEN *=)' \
  -- . ':!package-lock.json' \
  | grep -E '^COMMIT|^\+.*(sk_live|sk_test|sk-[A-Za-z0-9]|whsec_|mongodb(\+srv)?://|GOCSPX|AIza|SECRET *=|TOKEN *=)'
```

Run it on your own computer, and don't paste the output anywhere public.

### 4. Settings outside the code

Only the maintainer can see most of these. Tick each one that matches, and add a note.

**The host** (to be confirmed):

- [ ] **People:** two-factor authentication on, and only those who need it.
- [ ] **Settings** match the runbook's [Settings](runbook.md#settings), and previews don't have production's.
- [ ] **Logs** show no names, emails, keys or database addresses.
- [ ] **Old copies** of the site that are still reachable are deleted.

**Auth0:**

- [ ] **People:** two-factor authentication on for the tenant's admins.
- [ ] **Addresses:** only this site's are allowed for callback and logout.
- [ ] **Attack protection:** brute-force and breached-password protection on.
- [ ] **Google sign-in** uses the maintainer's own keys, not Auth0's development keys.

**OpenAI:**

- [ ] **Its own project and key** for each environment.
- [ ] **A monthly budget and an alert,** and nobody else uses the key.

**Stripe:**

- [ ] **People:** two-factor authentication on.
- [ ] **Keys:** test keys everywhere but production, and unused keys removed.
- [ ] **Webhook:** one endpoint for each environment, with its own signing secret, for only the events in the
  [runbook](runbook.md#set-up-stripes-webhook).

**MongoDB:**

- [ ] **People:** only those who need it, with two-factor authentication.
- [ ] **The site's user** can only read and write `blogstandard`. One server and user per environment.
- [ ] **Network access:** not open to everyone if the host allows it.
- [ ] **Backups:** how far back it can be restored, and one restore tried.

**GitHub:**

- [ ] **Account:** two-factor authentication on, and unused tokens, keys and apps removed.
- [ ] **A ruleset for `main`:** block force pushes and deletion, and require CI once there is one.
- [ ] **Secret scanning and push protection:** on.
- [ ] **Dependabot alerts:** on, and looked at.
- [ ] **Code scanning:** CodeQL, on pull requests, `main` and weekly.
- [ ] **Actions:** read-only token by default.

### 5. Decisions

One line for each finding or setting that is accepted, or fixed later, with why.

| Item | Decision | Why | By | Date |
|---|---|---|---|---|
| | | | | |

The review is finished when every part is done and nothing critical or high is open. Then add the date and commit to the
[Reviews](#reviews) table.
