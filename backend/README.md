# Team CZN sponsorship backend

The GitHub Pages site is static. Bid storage and email must run in a separate backend. This Worker uses Cloudflare D1 for durable bid records and Resend for email delivery.

## 1. Create the database

Create a Cloudflare D1 database named `team-czn-bids`, then run `schema.sql` against it. Copy its database ID into `wrangler.toml`.

## 2. Configure email

Create a Resend account, verify a sending domain, and create an API key. Set Worker secrets:

```sh
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put NOTIFY_EMAIL
```

When prompted for `NOTIFY_EMAIL`, enter `chanakya.server@gmail.com`. The recipient is stored as a Worker secret, not in the public website source.

Update `RESEND_FROM` in `wrangler.toml` to an address on your verified sending domain. The notification recipient is configured as `chanakya.server@gmail.com`.

## 3. Configure and deploy

Install Wrangler and authenticate with Cloudflare, then deploy from this directory:

```sh
npx wrangler deploy
```

Set `ALLOWED_ORIGIN` to the exact published GitHub Pages origin. After deployment, copy the Worker URL into `sponsor-config.js` as `window.CZN_SPONSOR_API`, then commit that file.

## 4. Test

Submit a small test bid through `sponsor.html`. Confirm that the row appears in D1 and the notification arrives. Do not commit API keys or other secrets.

## Important

- The public form stays disabled until the Worker URL is configured.
- D1 stores each proposal before the email is sent. If email delivery fails, the proposal remains stored; inspect the Worker logs and resend the notification manually.
- Add rate limiting / bot protection (for example Cloudflare Turnstile) before promoting the public form widely.
- The Worker validates input and restricts browser origins, but production launch should include abuse monitoring and retention/privacy disclosures.


## Strava athlete dashboard

1. Create an app at https://www.strava.com/settings/api. Set the Authorization Callback Domain to your deployed Worker hostname (without protocol or path).
2. Add Worker secrets: `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` using `npx wrangler secret put`.
3. Set `STRAVA_REDIRECT_URI` in `wrangler.toml` to the exact Worker callback URL: `https://YOUR-WORKER-HOST/strava/callback`.
4. Apply the updated D1 schema to add the `strava_tokens` table.
5. Deploy the Worker and set `window.CZN_STRAVA_API` in `strava-config.js` to the Worker origin (for example `https://YOUR-WORKER-HOST`).
6. Visit `athlete.html` and choose Connect Strava. Confirm the connected athlete ID is 115876636.

The app requests `read,activity:read,profile:read_all`. No write permission is requested. The Worker stores refresh tokens in D1 and never sends them to the browser. The dashboard displays Strava activity totals and recent activity achievements.

**Trophy Case limitation:** Strava's public API exposes activity stats and per-activity achievement counts, but does not provide the complete challenge Trophy Case/badge collection as a documented API resource. Do not label derived milestones as official Strava badges. To reproduce your exact earned challenge badges, add verified badge images/titles from a Trophy Case screenshot or manually supplied badge list.
