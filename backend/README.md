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
