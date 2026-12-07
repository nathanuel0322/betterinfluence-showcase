# Better Influence (A Better Impact)

A Better Impact is a creator marketplace for climate-minded content creators. Creators pledge to keep fossil fuel ads off their social media, then get paired with sustainable and clean energy brands for paid campaigns. Brands post campaigns, creators apply and submit drafts, and brands review the drafts before anything goes live. Talent agencies can manage a roster of creators on a paid plan.

It's live at [abetterinfluence.com](https://abetterinfluence.com).

I built it with a team of about six from January 2024 to January 2025, and I wrote most of the web app: about 200 of its 351 commits and about 84% of the lines added to its source code.

The real repo belongs to the company and stays private. This repo is the public version: how the app is put together, the parts I'm proudest of, and a few code excerpts. Keys, service addresses, user data, and teammates' names are all left out.

<p>
  <img src="screenshots/home.jpg" alt="Home page: A Better Impact Platform, with buttons for creators, brands and agencies" width="49%">
  <img src="screenshots/brands.jpg" alt="Brands page: Claim Your Spot, for sustainable and clean energy brands" width="49%">
</p>
<p>
  <img src="screenshots/creator-landing.jpg" alt="Creator landing page: sign up for a free media kit" width="98%">
</p>

## Architecture

```mermaid
flowchart LR
    subgraph browser["Browser: React + TypeScript (Vite)"]
        app["Web app<br/>creators, brands, agencies, admin"]
    end

    supa["Supabase<br/>auth, Postgres, realtime"]
    tt["TikTok API v2"]
    ig["Instagram Graph API"]
    node["Express server<br/>(file upload credentials)"]
    b2["Backblaze B2<br/>images and draft videos"]
    api["Separate API service<br/>TikTok OAuth, Stripe, emails"]
    stripe["Stripe"]

    app -->|"auth, queries, live updates"| supa
    app -->|"stats with the creator's token"| tt
    app -->|"stats with the creator's token"| ig
    app -->|"upload URL and token"| node
    app -->|"direct upload"| b2
    node --> b2
    app -->|"link TikTok, refresh tokens, checkout"| api
    api --> stripe
    api --> supa
```

- **The client does most of the work.** Supabase handles sign-in and the database, so the React app reads and writes its own rows directly. A realtime subscription on the signed-in user's row keeps every screen current when their data changes.
- **Files skip the server.** Images are compressed in the browser, and the app gets an upload URL from a small Express server, then sends the file straight to Backblaze B2 with a SHA-1 checksum. Large draft videos never pass through our server.
- **A separate API service** handles the steps that need secrets: TikTok's OAuth code exchange and token refresh, Stripe checkout and subscription checks, and invite and reminder emails.

## Who uses it

| Role | What they can do |
| --- | --- |
| Creator | Sign the pledge, link TikTok and Instagram, set rates, get a public media kit, browse and apply to campaigns, submit drafts, and track their work |
| Brand | Post campaigns with briefs and assets, review applicants, approve drafts or send them back with feedback, and see partner agencies' creators |
| Agency | Pick a monthly or yearly plan through Stripe, invite their creators, send reminders, and manage the subscription |
| Admin | Send mass invites and reminders to creators on the waitlist |

The role lives in the Supabase user's metadata, and it decides which table (creators, brands, or agencies) the app loads the profile from.

## The campaign workflow

```mermaid
sequenceDiagram
    participant B as Brand
    participant App as Web app
    participant DB as Supabase
    participant C as Creator

    B->>App: List a campaign (brief, budget, assets)
    App->>DB: insert opportunity, assets to B2
    C->>App: Browse campaigns, apply with a pitch
    App->>DB: insert application
    Note over B,C: Brand accepts the creator
    C->>App: Submit a draft (video or images + caption)
    App->>DB: draft to B2, progress = "In Review"
    B->>App: Review in the review hub
    alt Approved
        App->>DB: progress = "Approved"
    else Needs changes
        App->>DB: progress = "Re-Submit", with feedback
        C->>App: Submit a new draft
    end
```

## Media kits with live stats

Every creator gets a public media kit page at their own handle, which they can send to brands. Instead of screenshots of their analytics, it shows numbers pulled live from TikTok and Instagram.

- **Linking accounts.** Instagram links through Facebook sign-in on Supabase (`linkIdentity`), with the Instagram insights scopes. The app then finds the Facebook page that has an Instagram business account attached. TikTok links through TikTok's OAuth flow, with a CSRF state cookie checked when TikTok redirects back.
- **The last 30 days, not lifetime totals.** Brands care about how a creator is doing now. Instagram's API can filter by date. TikTok's can't, so the app pages through the video list until it reaches a video older than 30 days.
- **Engagement rate.** Average likes, comments, shares, and views or reach per post, plus an engagement rate. On TikTok that's interactions per view. On Instagram it's interactions per account reached.
- **Audience.** Instagram's reached-audience breakdowns by age, country, and gender show on the kit as well.
- **Tokens that expire.** If TikTok rejects the access token, the app checks the refresh token. If the refresh token still works, the API service gets a new access token and saves it, and the request is retried. If it has expired too, the creator is sent back through TikTok's link flow.

Excerpts:

- [excerpts/tiktok_token.ts](excerpts/tiktok_token.ts): the refresh-or-relink decision above.
- [excerpts/tiktok_metrics.ts](excerpts/tiktok_metrics.ts): paging through 30 days of TikTok videos and computing the averages.
- [excerpts/instagram_metrics.ts](excerpts/instagram_metrics.ts): the same numbers from Instagram in one pass.

Each excerpt is my own code, trimmed for reading. Logging and commented-out code are removed, and no logic is added.

## Data model

| Table | What it holds |
| --- | --- |
| `creators` | Profile, rates, content categories, linked TikTok and Instagram credentials, and audience data |
| `brands` | Company details |
| `agencies` | Plan and Stripe customer |
| `opportunities` | Campaigns posted by brands |
| `applications` | Creators' applications to campaigns |
| `creator_opportunities` | Accepted work: draft media, caption, progress, and brand feedback |
| `creator_waitlist`, `brand_waitlist`, `invited_creators` | Signups and invites before launch |

A database view exposes only the safe columns of an agency's roster to brands.

## What I'd change

This was my first product with real users and a team, and it shows in places. If I rebuilt it today:

- **Tests.** There are none. The metric math and the token logic are the first things I'd cover, the way my booking platform now has 120 tests in CI.
- **Move the API calls behind the server.** Stats are fetched from the browser with the creator's token. A server-side job that fetches and caches them would keep tokens out of the client and make media kits load faster.
- **Smaller components.** The settings screen is about 1,400 lines, and user loading is duplicated in two places in the router. I'd split them up and use route guards instead of having each screen redirect itself.
- **Instagram token refresh.** TikTok tokens refresh on their own, but Instagram's don't yet.

## Stack

`React` `TypeScript` `Vite` `Supabase` `PostgreSQL` `Express` `Node.js` `Backblaze B2` `Stripe` `TikTok API` `Instagram Graph API`
