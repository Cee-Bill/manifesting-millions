// Sends the reminder emails. Runs every 15 minutes from .github/workflows/remind.yml.
// All timing comes from Settings in the app (stored in data.json in the data repo).
//
// Env: DATA_REPO (owner/name), DATA_TOKEN, SMTP_USER, SMTP_PASS
// "backup" below is the email that goes to everyone when the week still is not bought.
// Optional: SMTP_HOST (default smtp.gmail.com), SMTP_PORT (465), DRY_RUN=1, DATA_FILE (local json, for testing), NOW (ISO time, for testing)

import { readFile } from "node:fs/promises";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const utc = ymd => { const [y, m, d] = ymd.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addDays = (ymd, n) => new Date(utc(ymd).getTime() + n * 864e5).toISOString().slice(0, 10);
const mondayOf = ymd => addDays(ymd, -((utc(ymd).getUTCDay() + 6) % 7));
const fmtDay = ymd => { const d = utc(ymd); return `${DOW[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

export function nowIn(tz, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map(x => [x.type, x.value]));
  return { ymd: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

// Rotation: same rules as index.html
function baseBuyer(d, wk) {
  const n = d.members.length; if (!n) return null;
  const i = Math.round((utc(wk) - utc(mondayOf(d.config.startDate))) / (7 * 864e5));
  return i < 0 ? null : d.members[i % n].id;
}
export const buyerOf = (d, wk) => { const o = (d.overrides || {})[wk]; return (o && d.members.some(m => m.id === o)) ? o : baseBuyer(d, wk); };
export function backupOf(d, wk) { const me = buyerOf(d, wk); for (let i = 1; i <= d.members.length + 2; i++) { const b = buyerOf(d, addDays(wk, 7 * i)); if (b && b !== me) return b; } return null; }
const drawDates = (d, wk) => d.config.drawDays.map(x => addDays(wk, (x + 6) % 7)).sort();

/** Decide which emails are due right now. Pure: returns [{key, to:[ids], kind}] */
export function due(d, now) {
  const c = d.config, wk = mondayOf(now.ymd), out = [], sent = d.sent || {};
  const buyer = buyerOf(d, wk); if (!buyer) return out;
  if (d.weeks?.[wk]?.bought) return out;
  const dd = drawDates(d, wk), dow = utc(now.ymd).getUTCDay(), late = now.hm >= c.reminderTime;
  const add = (key, to, kind) => { if (!sent[key]) out.push({ key, to, kind }); };
  if (dow === c.reminderDay && late && now.ymd <= dd[dd.length - 1]) add(`${wk}:buyer`, [buyer], "buyer");
  if (c.nudgeOnDrawDays && dd.includes(now.ymd) && late && !(dow === c.reminderDay)) add(`${wk}:nudge:${now.ymd}`, [buyer], "nudge");
  if (c.backupAlert && now.ymd === dd[0] && now.hm >= c.backupAlertTime) { const b = backupOf(d, wk); add(`${wk}:backup`, d.members.map(m => m.id), "backup"); }
  return out;
}

export function compose(d, job, now) {
  const c = d.config, wk = mondayOf(now.ymd), m = id => d.members.find(x => x.id === id);
  const buyer = m(buyerOf(d, wk)), backup = m(backupOf(d, wk)) || buyer, dd = drawDates(d, wk).map(fmtDay).join(" + ");
  const cost = c.ticketPrice * c.drawDays.length, url = c.siteUrl || "";
  const head = { buyer: `${buyer.name}, it's your turn to buy`, nudge: `${buyer.name}, the draw is today`, backup: `This week's ticket isn't bought yet` }[job.kind];
  const line = { buyer: `Buy ${c.game} for ${dd}.`, nudge: `${c.game} isn't marked bought yet.`, backup: `${buyer.name} is up this week. If ${buyer.name} can't, ${backup.name} steps in and they trade weeks. Already bought? Anyone can mark it.` }[job.kind];
  const wa = "https://wa.me/?text=" + encodeURIComponent(`✅ ${c.groupName}\n${c.game} for ${dd} is bought. Proof below 👇`);
  const color = COLORS[buyer.color % 8];
  const btn = (href, label, bg, fg) => href ? `<a href="${esc(href)}" style="display:inline-block;background:${bg};color:${fg};text-decoration:none;font-weight:700;padding:12px 18px;border-radius:12px;margin:0 8px 8px 0">${label}</a>` : "";
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:440px;margin:0 auto;color:#191919">
  <div style="background:${color};border-radius:18px;padding:22px">
    <div style="font-size:13px;font-weight:600;opacity:.8">${esc(c.groupName)}</div>
    <div style="font-size:30px;font-weight:800;line-height:1.1;margin:6px 0 10px">${esc(head)}</div>
    <div style="font-size:16px;margin-bottom:14px">${esc(line)}</div>
    <div style="background:rgba(255,255,255,.75);border-radius:999px;display:inline-block;padding:6px 12px;font-weight:700;font-size:14px;margin-bottom:16px">${esc(dd)}, $${cost}</div><br>
    ${btn(url, "Mark bought", "#191919", "#ffffff")}${btn(wa, "Share proof on WhatsApp", "#ffffff", "#191919")}
  </div></div>`;
  const text = `${head}\n${line}\n${dd}, $${cost}\n${url}`;
  return { subject: `${c.groupName}: ${head}`, html, text, to: job.to.map(id => m(id)?.email).filter(Boolean) };
}

/* ---------- GitHub data file ---------- */
const api = () => `https://api.github.com/repos/${process.env.DATA_REPO}/contents/data.json`;
const hdr = () => ({ Authorization: `Bearer ${process.env.DATA_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "mm-reminders" });
async function readData() {
  if (process.env.DATA_FILE) return { data: JSON.parse(await readFile(process.env.DATA_FILE, "utf8")), sha: null };
  const r = await fetch(api(), { headers: hdr() });
  if (r.status === 404) return { data: null };
  if (!r.ok) throw new Error(`Reading data.json failed: ${r.status}`);
  const j = await r.json();
  return { data: JSON.parse(Buffer.from(j.content, "base64").toString("utf8")), sha: j.sha };
}
async function markSent(keys, stamp) {
  if (process.env.DATA_FILE || process.env.DRY_RUN) return;
  for (let i = 0; i < 4; i++) {
    const { data, sha } = await readData();
    data.sent ||= {}; for (const k of keys) data.sent[k] = stamp;
    const cutoff = addDays(stamp.slice(0, 10), -60);           // keep the log small
    for (const k of Object.keys(data.sent)) if (k.slice(0, 10) < cutoff) delete data.sent[k];
    const r = await fetch(api(), { method: "PUT", headers: hdr(), body: JSON.stringify({ message: "reminders sent", content: Buffer.from(JSON.stringify(data, null, 1)).toString("base64"), sha }) });
    if (r.ok) return;
    if (r.status !== 409 && r.status !== 422) throw new Error(`Saving sent log failed: ${r.status}`);
  }
  throw new Error("Saving sent log failed after retries");
}

async function main() {
  const { data } = await readData();
  if (!data || !data.members?.length) return console.log("No members yet. Nothing to send.");
  const at = process.env.NOW ? new Date(process.env.NOW) : new Date();
  const now = nowIn(data.config.timezone, at), jobs = due(data, now);
  console.log(`Local time ${now.ymd} ${now.hm} (${data.config.timezone}). Due: ${jobs.map(j => j.kind).join(", ") || "none"}`);
  if (!jobs.length) return;
  let mailer = null;
  if (!process.env.DRY_RUN) {
    const nodemailer = (await import("nodemailer")).default;
    mailer = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.gmail.com", port: +(process.env.SMTP_PORT || 465), secure: +(process.env.SMTP_PORT || 465) === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  }
  const done = [];
  for (const job of jobs) {
    const mail = compose(data, job, now);
    if (!mail.to.length) { console.log(`Skip ${job.kind}: no email on file`); done.push(job.key); continue; }
    if (mailer) await mailer.sendMail({ from: `"${data.config.groupName}" <${process.env.SMTP_USER}>`, to: mail.to.join(", "), subject: mail.subject, html: mail.html, text: mail.text });
    console.log(`${mailer ? "Sent" : "Would send"} ${job.kind} to ${mail.to.length} recipient(s): ${mail.subject}`);
    done.push(job.key);
  }
  await markSent(done, `${now.ymd} ${now.hm}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e.message); process.exit(1); });
