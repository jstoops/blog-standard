# Architecture

How Blog Standard fits together: what people do with it, which parts it's made of, where they run, and why it was built this
way. It describes the code as it was on 2026-12-24 (`50c861d`).

What the site must do is in the [specification](specification.md), whose IDs (`BR`, `FR`, `NFR`) are used here. How to run it is
in the [runbook](runbook.md).

**The repository is public.** Never write passwords, keys, database addresses or account emails here. A weakness that
isn't fixed yet goes in the maintainer's private security repository, never here, in a commit or in a pull request.

## Contents

- [Business architecture](#business-architecture)
- [Logical architecture](#logical-architecture)
- [Physical architecture](#physical-architecture)
- [Design decision log](#design-decision-log)

## Business architecture

```mermaid
flowchart LR
  writer(["Writer"])
  maintainer(["Maintainer"])

  subgraph site["Blog Standard"]
    account["Have an account"]
    buy["Buy tokens"]
    generate["Generate a post"]
    keep["Read and delete posts"]
  end

  release["Test, release and run the site"]
  auth0[["Auth0"]]
  stripe[["Stripe"]]
  openai[["OpenAI"]]

  writer --> account & buy & generate & keep
  account --> auth0
  buy --> stripe
  generate --> openai
  maintainer --> release
  release -.-> site
  maintainer -- "refunds, prices, blocked accounts" --> auth0 & stripe
```

A **token** here is a credit on the site: one post costs one. It isn't one of OpenAI's tokens, which are what OpenAI charges the
maintainer for. There is no admin page. Accounts are managed in Auth0, and payments in Stripe.

| Capability | Business requirements | Functional requirements |
|---|---|---|
| Have an account | BR-02 | FR-01, FR-02 |
| Buy tokens | BR-03 | FR-10 to FR-13 |
| Generate a post | BR-01, BR-04 | FR-20 to FR-24 |
| Read and delete posts | BR-01 | FR-30 to FR-33 |
| Test, release and run the site | BR-06 | none: NFR-40 to NFR-43 |

## Logical architecture

### The parts

```mermaid
flowchart TB
  subgraph browser["Browser"]
    pages["Pages and the sidebar (React)"]
    ctx["List of posts (postsContext)"]
  end

  subgraph next["Next.js app, Pages Router"]
    ssr["getServerSideProps: session, balance, newest posts"]
    api["API routes: generatePost, getPosts, deletePost, addTokens"]
    auth["api/auth: Auth0's routes"]
    hook["api/webhooks/stripe"]
    mongo["lib/mongodb.js"]
  end

  db[("MongoDB: blogstandard")]
  auth0[["Auth0"]]
  stripe[["Stripe"]]
  openai[["OpenAI"]]

  pages -- "page requests" --> ssr
  pages & ctx -- "fetch" --> api
  pages --> auth <--> auth0
  ssr & api & hook --> mongo --> db
  api --> openai & stripe
  stripe -- "payment_intent.succeeded" --> hook
```

| Part | Where |
|---|---|
| Pages | [`pages/`](../pages): home, `post/new`, `post/[postid]`, `token-topup`, `success` |
| API routes | [`pages/api/`](../pages/api) |
| What every signed-in page loads | [`utils/getAppProps.js`](../utils/getAppProps.js) |
| Layout with the sidebar | [`components/AppLayout/`](../components/AppLayout) |
| List of posts in the browser | [`context/postsContext.js`](../context/postsContext.js) |
| Database connection | [`lib/mongodb.js`](../lib/mongodb.js) |

Pages are protected with Auth0's `withPageAuthRequired`, and the routes for posts with `withApiAuthRequired`. Every query for a post
also asks for the user's own id, so a writer only gets their own posts.

### The data

```mermaid
erDiagram
  users ||--o{ posts : writes

  users {
    ObjectId _id PK
    string auth0Id "Auth0's id of the user"
    int availableTokens
  }
  posts {
    ObjectId _id PK
    ObjectId userId FK
    string topic
    string keywords "separated by commas"
    string title
    string metaDescription
    string postContent "Markdown"
    date created
  }
```

MongoDB has no schema and the code makes no indexes. A user's record is made by their **first purchase**, not when they sign up.
Name, email and picture stay at Auth0, and come with the session.

### Generating a post

```mermaid
sequenceDiagram
  actor Writer
  participant Page as New post page
  participant API as api/generatePost
  participant DB as MongoDB
  participant AI as OpenAI

  Writer->>Page: topic and keywords
  Page->>API: POST
  API->>DB: does the user have tokens?
  API->>AI: write the post, as Markdown
  AI-->>API: post
  API->>AI: write a title and description for it, as JSON
  AI-->>API: title and description
  API->>DB: take one token, and save the post
  API-->>Page: the post's id
  Page->>Writer: opens the post
```

Two requests are made to OpenAI for each post, both to `gpt-4o-mini`. Nothing is shown until both are done.

### Buying tokens

```mermaid
sequenceDiagram
  actor Writer
  participant Page as Token page
  participant API as api/addTokens
  participant Stripe
  participant Hook as api/webhooks/stripe
  participant DB as MongoDB

  Writer->>Page: Add tokens
  Page->>API: POST
  API->>Stripe: make a checkout session, with the user's id
  Stripe-->>Page: address of Stripe's page
  Writer->>Stripe: pays
  Stripe-->>Writer: back to the thank-you page
  Stripe->>Hook: payment_intent.succeeded, signed
  Hook->>DB: add 10 tokens
```

The site never sees a card number. The thank-you page shows before the tokens are added, if Stripe's message is slow.

## Physical architecture

Where the site is hosted isn't recorded in the repository: see
[decision 1](maintenance-plan.md#decisions-for-the-maintainer). It needs a host that runs Next.js, with these around it. The settings
are in the [runbook](runbook.md#settings).

```mermaid
flowchart TB
  device["Writer's browser"]
  github["GitHub: main branch"]
  host["Next.js host (to be confirmed)"]
  db[("MongoDB")]
  auth0["Auth0"]
  stripe["Stripe"]
  openai["OpenAI"]

  device -- "HTTPS" --> host
  device -- "signs in" --> auth0
  device -- "pays" --> stripe
  github -. "release" .-> host
  host --> db & auth0 & stripe & openai
  stripe -- "webhook" --> host
```

## Design decision log

Every decision that shapes the site, and why. **Add new ones in the pull request that makes them,** with the next number. A
number is never used again: when a decision is replaced, keep the row and change its status.

"Original" decisions are from when the site was built, in March 2025. "Not recorded" means that nobody wrote the reason down, and
it isn't guessed here.

| ID | Date | Decision | Why | What it means for the site | Status |
|---|---|---|---|---|---|
| DD-01 | Original | Next.js 13 with the Pages Router | Not recorded | Data is loaded in `getServerSideProps` and API routes. The version no longer gets fixes | To be replaced ([task 4](maintenance-plan.md#4-update-the-packages)) |
| DD-02 | Original | Auth0 for sign-in | Not recorded | No passwords on the site. One more service to look after | In use |
| DD-03 | Original | MongoDB, with its own driver and no schema | Not recorded | Nothing but the code checks the data | In use |
| DD-04 | Original | Writers pay in advance, in tokens, through Stripe's own page | Not recorded | The balance must be right, since each post costs real money | In use |
| DD-05 | Original | The balance is kept in MongoDB, and added to by a webhook | Not recorded | Each site needs its own webhook and secret | In use |
| DD-06 | Original | `gpt-4o-mini`, in two requests: the post, then its title and description | Not recorded | The model is written in the code, not a setting | In use |
| DD-07 | Original | The topic and keywords are marked off with triple hyphens in the instructions to the AI | To stop a topic from changing the instructions ([README](../README.md)) | It helps, but is no guarantee | In use |
| DD-08 | Original | Posts are shown with `react-markdown`, without raw HTML | Not recorded | HTML in a post shows as text and can't run | In use |
