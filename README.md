# BasePV

**Video ads, websites, and lead systems for roofing and trade contractors in the Northeast.**
Founded by [Jose Pomavilla](https://linkedin.com/in/josepomavilla). Live at **[basepv.com](https://basepv.com)**.

I grew up working in my family's roofing business. BasePV builds the full path from a homeowner seeing an ad to a booked estimate: the video, the website, the lead form, and the alert that reaches the owner's phone.

## Client work

| Client | What I built | Live |
|---|---|---|
| **Safe Home Roofing** (MA · NH · RI) | Website with a free-estimate form, a video ad with drone footage, and **[Tradebase](https://github.com/JoseCodezz/tradebase)**, a custom CRM that replaced their paid job-tracking software | [safehomeroofs.com](https://safehomeroofs.com) |
| **Imperial Construction & Carpentry** (MA) | Designed in Figma and coded from scratch. Quote form on the first screen, with leads emailed to the owner through Resend. Deployed on Cloudflare Pages from GitHub | [imperialconstruction.org](https://imperialconstruction.org) |
| **Kelly's Construction Corp** (MA · RI) | Website with an estimate form and financing callout. I manage their domain, DNS, and Microsoft 365 company email every month | [kellysconstructioncorp.com](https://kellysconstructioncorp.com) |
| **KLS Construction** (CT) | A 37-second vertical Facebook and Instagram ad, filmed on their job sites with the owner on camera | [Watch on basepv.com](https://basepv.com) |

<p>
  <img src="public/safehome-site.jpg" width="32%" alt="Safe Home Roofing website" />
  <img src="public/imperial.jpg" width="32%" alt="Imperial Construction website" />
  <img src="public/kellys-site.jpg" width="32%" alt="Kelly's Construction website" />
</p>

## What I handle for clients

- **Websites:** designed in Figma and built mobile-first, each with a quote form that sends leads straight to the owner
- **Infrastructure:** domains, Cloudflare DNS and SSL, Microsoft 365 email, domain transfers and email migrations with no downtime
- **Lead systems:** website and Meta ad leads flowing into a pipeline with follow-up tracking ([Tradebase](https://github.com/JoseCodezz/tradebase))
- **Video and ads:** job-site filming, editing, and managing Meta ad campaigns

## This repo: the basepv.com landing page

A one-page site deployed as a **Cloudflare Worker** with static assets. The Worker serves `public/` and sends each inquiry by email through **Resend**.

```
public/          the page and its media
src/worker.js    routes /api/inquiry to the form handler; everything else is served as static files
src/inquiry.js   validates the form and emails the lead
wrangler.jsonc   Worker config
```

### Deploy

Connected to Cloudflare Workers through its Git integration, so every push to `main` deploys automatically (deploy command: `npx wrangler deploy`). Set these in **Worker → Settings → Variables and Secrets**:

| Name | Type | Purpose |
|---|---|---|
| `RESEND_API_KEY` | Secret | Resend API key |
| `LEAD_TO` | Variable | Inbox that receives leads (comma-separate several) |
| `LEAD_FROM` | Variable | Sender, e.g. `BasePV Leads <leads@basepv.com>` (domain verified in Resend) |

`keep_vars` is on, so variables set in the dashboard survive later deploys. No keys are stored in this repo.
