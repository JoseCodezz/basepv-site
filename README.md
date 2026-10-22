# BasePV landing page

One-page site for booking calls. Static `index.html` plus a Cloudflare Pages Function that emails each inquiry through Resend.

## Deploy (Cloudflare Pages, Git integration)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick this repo.
2. Build settings: Framework preset **None**, build command **empty**, output directory **/**.
3. Settings → Variables and Secrets (Production):
   - `RESEND_API_KEY` (secret) — from resend.com → API Keys
   - `LEAD_TO` — inbox that receives leads (comma-separate for more than one)
   - `LEAD_FROM` — e.g. `BasePV Leads <leads@basepv.com>`; the domain must be verified in Resend
4. Redeploy so the variables take effect.
5. Custom domains → add `basepv.com` (and `www`). This replaces whatever the domain points to now.

## Test

Submit the form on the live site. You should get an email titled "New lead: …" within a few seconds, and the form should show "Request received."

## Files

- `index.html` — the page
- `functions/api/inquiry.js` — form handler (POST /api/inquiry)
- `jose.jpg`, `kls.mp4`, `kls-poster.jpg`, `safehome.mp4`, `safehome-poster.jpg`, `safehome-site.jpg`, `imperial.jpg`, `kellys-site.jpg` — media
