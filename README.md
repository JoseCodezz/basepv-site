# BasePV landing page

One-page site for booking calls, deployed as a Cloudflare Worker with static assets. The Worker serves `public/` and emails each inquiry through Resend.

## Deploy (Cloudflare Workers, Git integration)

1. Workers & Pages → Create → Import a repository → `JoseCodezz/basepv-site`.
2. Build command: **empty**. Deploy command: `npx wrangler deploy` (the default). Deploy.
3. Worker → Settings → Variables and Secrets:
   - `RESEND_API_KEY` (type **Secret**) — from resend.com → API Keys
   - `LEAD_TO` — inbox that receives leads (comma-separate for more than one)
   - `LEAD_FROM` — e.g. `BasePV Leads <leads@basepv.com>`; the domain must be verified in Resend
4. Test on the `*.workers.dev` URL, then Settings → Domains & Routes → add `basepv.com` and `www.basepv.com`.

`keep_vars` is on in `wrangler.jsonc`, so variables set in the dashboard survive future deploys.

## Files

- `public/` — the page and its media
- `src/worker.js` — routes `/api/inquiry` to the form handler, everything else to the static files
- `src/inquiry.js` — validates the form and sends the email
- `wrangler.jsonc` — Worker config
