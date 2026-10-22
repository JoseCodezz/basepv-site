// Form handler for POST /api/inquiry (called from src/worker.js)
// Emails each landing-page inquiry to you through Resend.
// Set these in the Worker → Settings → Variables and Secrets:
//   RESEND_API_KEY  (secret)  your Resend API key
//   LEAD_TO                   where leads go, e.g. you@basepv.com
//   LEAD_FROM                 a sender on a domain verified in Resend, e.g. "BasePV Leads <leads@basepv.com>"

const clean = (v, max = 500) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Bad request" }, 400); }

  // Honeypot: real people never fill this hidden field.
  if (clean(body.website)) return json({ ok: true });

  const lead = {
    name: clean(body.name, 120),
    company: clean(body.company, 160),
    phone: clean(body.phone, 40),
    email: clean(body.email, 200),
    trade: clean(body.trade, 60),
    area: clean(body.area, 160),
    need: (Array.isArray(body.need) ? body.need : [body.need]).map((n) => clean(n, 40)).filter(Boolean).join(", "),
    message: String(body.message ?? "").trim().slice(0, 3000),
  };

  if (!lead.name || !lead.company || !lead.phone) {
    return json({ ok: false, error: "Name, company and phone are required." }, 400);
  }
  if (!env.RESEND_API_KEY || !env.LEAD_TO || !env.LEAD_FROM) {
    return json({ ok: false, error: "Form is not configured yet." }, 500);
  }

  const rows = [
    ["Name", lead.name], ["Company", lead.company], ["Phone", lead.phone], ["Email", lead.email || "—"],
    ["Trade", lead.trade], ["Area", lead.area || "—"], ["Needs", lead.need || "—"],
  ];
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;color:#16171A">
      <h2 style="margin:0 0 12px">New BasePV inquiry</h2>
      <table cellpadding="6" style="border-collapse:collapse">
        ${rows.map(([k, v]) => `<tr><td style="color:#5C5D5A">${k}</td><td><b>${esc(v)}</b></td></tr>`).join("")}
      </table>
      ${lead.message ? `<p style="margin-top:16px;white-space:pre-wrap">${esc(lead.message)}</p>` : ""}
      <p style="margin-top:20px;color:#5C5D5A">Call them back fast. Reply to this email to answer them directly.</p>
    </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.LEAD_FROM,
      to: env.LEAD_TO.split(",").map((s) => s.trim()),
      reply_to: lead.email || undefined,
      subject: `New lead: ${lead.company} (${lead.trade || "contractor"})`,
      html,
    }),
  });

  if (!res.ok) return json({ ok: false, error: "Could not send. Please call or text instead." }, 502);
  return json({ ok: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}
