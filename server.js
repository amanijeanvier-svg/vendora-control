// VENDORA CONTROL — serveur d'administration (Render). Node 18+, AUCUNE dépendance.
// La clé secrète Supabase reste ICI (variables d'environnement Render), jamais dans le navigateur.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

const env = process.env;
const PORT = Number(env.PORT || 3000);
const SUPABASE_URL = (env.SUPABASE_URL || "").replace(/\/$/, "");
const SECRET_KEY = env.SUPABASE_SECRET_KEY || "";
const ADMIN_USER = env.ADMIN_USER || "";
const ADMIN_PASSWORD_HASH = env.ADMIN_PASSWORD_HASH || "";   // format  scrypt$sel$hash  (voir tools/make-password-hash.js)
const SESSION_SECRET = env.SESSION_SECRET || "";
const SESSION_HOURS = Number(env.SESSION_HOURS || 8);
const PAY_MODE = env.PAYMENT_MODE === "simulated" ? "simulated" : "off";   // "simulated" = TESTS SEULEMENT : n'importe quel détenteur d'une référence peut « payer » gratuitement
const WEBHOOK_SECRET = env.PAYMENT_WEBHOOK_SECRET || "";
// Wave Business (vrai prestataire) : clés fournies dans Render uniquement, jamais dans le navigateur ni dans GitHub.
const WAVE_KEY = env.WAVE_API_KEY || "", WAVE_SECRET = env.WAVE_WEBHOOK_SECRET || "", WAVE_BASE = env.WAVE_API_BASE || "https://api.wave.com";
// FedaPay : la confirmation est TOUJOURS revérifiée auprès de FedaPay avec votre clé secrète (le webhook ne sert que de signal).
const FEDA_KEY = env.FEDAPAY_SECRET_KEY || "", FEDA_BASE = env.FEDAPAY_API_BASE || (env.FEDAPAY_ENV === "live" ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1");
const PROVIDER = env.PAYMENT_PROVIDER === "fedapay" ? (FEDA_KEY ? "fedapay" : "") : env.PAYMENT_PROVIDER === "wave" ? (WAVE_KEY ? "wave" : "") : (WAVE_KEY ? "wave" : FEDA_KEY ? "fedapay" : "");   // Wave : la clé suffit (le secret du webhook est un renfort)
const txByRef = new Map();   // référence VP-… -> id de transaction FedaPay (secours si FedaPay ne renvoie pas l'id au retour)
const ownBase = req => (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || ("https://" + String(req.headers.host || "").replace(/[^a-zA-Z0-9.:-]/g, ""))).replace(/\/+$/, "");
let fedaHits = [];   // limite : 60 webhooks FedaPay par minute (chacun déclenche un appel sortant)
const SITE_URL = (env.SITE_URL || "https://amanijeanvier-svg.github.io/vendora-ai/").replace(/\/?$/, "/");
const COOKIE = "vc_session";
const SECURE = env.INSECURE_COOKIES === "1" ? "" : "; Secure";
const PUBLIC = path.join(__dirname, "public");

const missing = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "ADMIN_USER", "ADMIN_PASSWORD_HASH", "SESSION_SECRET"].filter(k => !env[k]);
if (missing.length) { console.error("Variables manquantes : " + missing.join(", ")); process.exit(1); }
if (SESSION_SECRET.length < 32) { console.error("SESSION_SECRET doit faire au moins 32 caractères."); process.exit(1); }

/* ---------- Sécurité : mot de passe, session, limitation des essais ---------- */
const sha = s => crypto.createHash("sha256").update(s).digest();
const safeEq = (a, b) => crypto.timingSafeEqual(sha(String(a)), sha(String(b)));
function checkPassword(pw) {
  const [alg, salt, hash] = ADMIN_PASSWORD_HASH.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const got = crypto.scryptSync(String(pw), Buffer.from(salt, "hex"), 64);
  const want = Buffer.from(hash, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
const b64 = b => Buffer.from(b).toString("base64url");
function sign(payload) { const body = b64(JSON.stringify(payload)); return body + "." + crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url"); }
function readSession(req) {
  const c = (req.headers.cookie || "").split(";").map(s => s.trim()).find(s => s.startsWith(COOKIE + "="));
  if (!c) return null;
  const [body, mac] = c.slice(COOKIE.length + 1).split(".");
  if (!body || !mac) return null;
  const want = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (!safeEq(mac, want)) return null;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()); return p.exp > Date.now() && p.u === ADMIN_USER ? p : null; } catch { return null; }
}
const fails = new Map(); // ip -> {n, until}
/* Plafond global de connexion : l'en-tête d'adresse peut être falsifié, ce compteur ne dépend pas de lui. */
let loginFails = [];
function ip(req) { return (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "?").split(",")[0].trim(); }
function locked(i) { const f = fails.get(i); return f && f.n >= 5 && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 60000) : 0; }
function fail(i) { const f = fails.get(i) || { n: 0 }; f.n++; f.until = Date.now() + 15 * 60000; fails.set(i, f); }
setInterval(() => { const t = Date.now(); for (const [k, v] of fails) if (v.until < t) fails.delete(k); }, 600000).unref();

/* ---------- Supabase (clé secrète, côté serveur uniquement) ---------- */
const RPC_ALLOW = new Set(["ctl_whoami", "get_payment_info", "admin_set_payment_info", "admin_subscription_overview", "admin_review_subscription_request",
  "admin_set_subscription", "admin_suspend_subscription", "admin_upsert_plan", "admin_set_plan_enforcement", "admin_commission_overview",
  "admin_set_commission_settings", "admin_record_commission_payment", "admin_finance_overview", "admin_add_expense", "admin_delete_expense",
  "admin_set_reinvest_percent", "admin_export_backup", "admin_set_review_status",
  "admin_payments_overview", "admin_seller_grades", "admin_set_grade_override", "admin_set_certification", "admin_grade_log", "admin_set_grade_settings",
  "admin_payment_link_requests", "admin_set_payment_link", "admin_decide_payment_link",
  "admin_commission_links", "admin_set_commission_min", "admin_set_commission_link", "admin_decide_commission"]);
const sbHeaders = (extra) => Object.assign({ apikey: SECRET_KEY, Authorization: "Bearer " + SECRET_KEY, "Content-Type": "application/json" }, extra);
async function sb(pathAndQuery, opts = {}) {
  const r = await fetch(SUPABASE_URL + pathAndQuery, { ...opts, headers: sbHeaders(opts.headers), signal: AbortSignal.timeout(25000) });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data, headers: r.headers };
}
const LISTS = { // vue -> {table, colonnes affichées, tri}
  stores:   { table: "stores",   cols: ["id", "owner_id", "name", "slug", "city", "phone", "status", "verified", "created_at"], order: "created_at.desc" },
  orders:   { table: "orders",   cols: ["id", "order_number", "store_id", "customer_name", "customer_phone", "total_amount", "currency", "status", "payment_status", "payment_method", "delivery_status", "created_at"], order: "created_at.desc" },
  products: { table: "products", cols: ["id", "store_id", "name", "price", "stock", "status", "updated_at"], order: "updated_at.desc" },
  reviews:  { table: "product_reviews", cols: ["id", "product_id", "store_id", "rating", "comment", "status", "created_at"], order: "created_at.desc" }
};
const pick = (row, cols) => Object.fromEntries(cols.filter(c => c in row).map(c => [c, row[c]]));
const num = (v, d, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : d; };

async function listView(view, q) {
  const cfg = LISTS[view]; if (!cfg) return { status: 404, data: { error: "Vue inconnue." } };
  const limit = num(q.get("limit"), 25, 1, 100), offset = num(q.get("offset"), 0, 0, 1e6);
  const r = await sb(`/rest/v1/${cfg.table}?select=*&order=${cfg.order}&limit=${limit}&offset=${offset}`, { headers: { Prefer: "count=exact" } });
  if (r.status >= 400) return { status: 502, data: { error: "Lecture impossible : " + (r.data?.message || r.status), table: cfg.table } };
  const total = Number((r.headers.get("content-range") || "").split("/")[1]) || 0;
  return { status: 200, data: { rows: r.data.map(x => pick(x, cfg.cols)), total, limit, offset } };
}
async function usersView(q) {
  const page = num(q.get("page"), 1, 1, 10000), per = 50;
  const a = await sb(`/auth/v1/admin/users?page=${page}&per_page=${per}`);
  if (a.status >= 400) return { status: 502, data: { error: "Lecture des utilisateurs impossible : " + (a.data?.msg || a.data?.message || a.status) } };
  const users = a.data.users || [];
  let prof = [];
  if (users.length) { const p = await sb(`/rest/v1/profiles?select=*&id=in.(${users.map(u => u.id).join(",")})`); if (p.status < 400) prof = p.data; }
  const byId = Object.fromEntries(prof.map(p => [p.id, p]));
  return { status: 200, data: { page, total: a.data.total ?? null, rows: users.map(u => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, confirmed: !!u.email_confirmed_at,
    full_name: byId[u.id]?.full_name || null, phone: byId[u.id]?.phone || null, role: byId[u.id]?.role || null })) } };
}
async function count(table, filter = "") {
  const r = await sb(`/rest/v1/${table}?select=id${filter}&limit=1`, { headers: { Prefer: "count=exact" } });
  return r.status < 400 ? Number((r.headers.get("content-range") || "").split("/")[1]) || 0 : null;
}
async function overview() {
  const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
  const [profiles, stores, products, orders, pending, delivered, recent] = await Promise.all([
    count("profiles"), count("stores"), count("products"), count("orders"), count("orders", "&status=eq.pending"), count("orders", "&status=in.(delivered,completed)"),
    sb(`/rest/v1/orders?select=created_at,total_amount,status&created_at=gte.${since}&order=created_at.asc&limit=5000`)]);
  const days = {}; for (let i = 0; i < 30; i++) days[new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10)] = { orders: 0, sales: 0 };
  let ok = recent.status < 400;
  if (ok) for (const o of recent.data) { const d = String(o.created_at).slice(0, 10); if (days[d]) { days[d].orders++; if (["delivered", "completed"].includes(o.status)) days[d].sales += Number(o.total_amount) || 0; } }
  return { counts: { profiles, stores, products, orders, pending, delivered }, series: ok ? Object.entries(days).map(([date, v]) => ({ date, ...v })) : [], generatedAt: new Date().toISOString() };
}

/* Photos des produits d'une boutique supprimée (stockage Supabase : dossier au nom de la boutique). */
async function removePhotos(storeIds) {
  let removed = 0, failed = false;
  for (const id of storeIds) {
    if (!/^[0-9a-f-]{36}$/i.test(String(id))) continue;
    for (let turn = 0; turn < 50; turn++) {
      const list = await sb("/storage/v1/object/list/product-images", { method: "POST", body: JSON.stringify({ prefix: id, limit: 100, offset: 0 }) }).catch(() => null);
      if (!list || list.status >= 400 || !Array.isArray(list.data)) { failed = true; break; }
      if (!list.data.length) break;
      const del = await sb("/storage/v1/object/product-images", { method: "DELETE", body: JSON.stringify({ prefixes: list.data.map(f => id + "/" + f.name) }) }).catch(() => null);
      if (!del || del.status >= 400) { failed = true; break; }
      removed += list.data.length;
    }
  }
  return { removed, failed };
}

/* ---------- HTTP ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
function send(res, status, body, headers = {}) {
  res.writeHead(status, Object.assign({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    "Content-Security-Policy": CSP, "Strict-Transport-Security": "max-age=31536000", "X-Robots-Tag": "noindex, nofollow" }, headers));
  res.end(body);
}
const json = (res, status, obj, h) => send(res, status, JSON.stringify(obj), Object.assign({ "Content-Type": "application/json; charset=utf-8" }, h));
function readBody(req) { return new Promise((ok, ko) => { let s = ""; req.on("data", c => { s += c; if (s.length > 100000) { ko(new Error("trop gros")); req.destroy(); } }); req.on("end", () => ok(s)); req.on("error", ko); }); }
function sameOrigin(req) { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } }

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x"); const p = url.pathname;
    if (p === "/healthz") return json(res, 200, { ok: true, version: "2026-12-22-liens-wave", payment_mode: PAY_MODE, webhook: !!WEBHOOK_SECRET, wave: !!(WAVE_KEY && WAVE_SECRET), fedapay: !!FEDA_KEY, fedapay_env: FEDA_KEY ? (FEDA_BASE.includes("sandbox") ? "sandbox" : "live") : null, provider: PROVIDER || null });
    // --- Paiements : confirmation signée du prestataire (sans session ; la signature fait foi) ---
    if (p === "/webhook/generic" && req.method === "POST") {
      if (!WEBHOOK_SECRET) return json(res, 404, { error: "Introuvable." });
      const raw = await readBody(req), mac = String(req.headers["x-signature"] || "");
      const want = crypto.createHmac("sha256", WEBHOOK_SECRET).update(raw).digest("hex");
      if (!mac || !safeEq(mac, want)) return json(res, 401, { error: "Signature invalide." });
      let e; try { e = JSON.parse(raw); } catch { return json(res, 400, { error: "Requête invalide." }); }
      const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "generic", p_event_id: String(e.event_id || ""), p_reference: String(e.reference || ""),
        p_amount: Number(e.amount), p_status: String(e.status || ""), p_txid: String(e.txid || ""), p_payload: e }) });
      return json(res, r.status >= 400 ? 500 : 200, r.status >= 400 ? { error: "Erreur." } : { ok: true, outcome: r.data && r.data.outcome });
    }
    // --- Wave : confirmation signée (Wave-Signature : t=<horodatage>,v1=<HMAC-SHA256(horodatage + corps)>) ---
    if (p === "/webhook/wave" && req.method === "POST") {
      if (!WAVE_SECRET) return json(res, 404, { error: "Introuvable." });
      const raw = await readBody(req), hdr = String(req.headers["wave-signature"] || "");
      const t = (/(?:^|,)t=(\d+)/.exec(hdr) || [])[1], sigs = [...hdr.matchAll(/v1=([0-9a-f]+)/g)].map(m => m[1]);
      const want = t ? crypto.createHmac("sha256", WAVE_SECRET).update(t + raw).digest("hex") : "";
      const fresh = t && Math.abs(Date.now() / 1000 - Number(t)) <= 300;
      if (!fresh || !sigs.some(x => safeEq(x, want))) return json(res, 401, { error: "Signature invalide." });
      let ev; try { ev = JSON.parse(raw); } catch { return json(res, 400, { error: "Requête invalide." }); }
      const d = ev.data || {}, done = ev.type === "checkout.session.completed" && d.payment_status === "succeeded" && d.currency === "XOF", bad = ev.type === "checkout.session.payment_failed";
      if (!(done || bad) || !d.client_reference) return json(res, 200, { ok: true, ignored: true });
      const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "wave", p_event_id: String(ev.id || ""), p_reference: String(d.client_reference),
        p_amount: Number(d.amount), p_status: done ? "paid" : "failed", p_txid: String(d.transaction_id || d.id || ""), p_payload: ev }) });
      return json(res, r.status >= 400 ? 500 : 200, r.status >= 400 ? { error: "Erreur." } : { ok: true, outcome: r.data && r.data.outcome });
    }
    // --- Paiement réel Wave : /pay/<référence> crée la session (montant lu dans la base) puis redirige vers Wave ---
    if (p.startsWith("/pay/") && req.method === "GET" && PAY_MODE !== "simulated" && PROVIDER === "wave") {
      const who = ip(req); if (locked(who)) return send(res, 429, "Trop d'essais.", { "Content-Type": "text/plain" });
      const ref = decodeURIComponent(p.slice(5));
      const lk = await sb("/rest/v1/rpc/server_payment_lookup", { method: "POST", body: JSON.stringify({ p_reference: ref }) });
      if (!lk.data || lk.data.status !== "created") { fail(who); return send(res, 404, "Paiement introuvable ou déjà traité.", { "Content-Type": "text/plain; charset=utf-8" }); }
      const w = await fetch(WAVE_BASE + "/v1/checkout/sessions", { method: "POST", headers: { Authorization: "Bearer " + WAVE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: String(lk.data.amount_xof), currency: "XOF", client_reference: lk.data.reference, success_url: ownBase(req) + "/pay-return/" + encodeURIComponent(lk.data.reference), error_url: SITE_URL + "?paiement=erreur" }), signal: AbortSignal.timeout(20000) }).catch(() => null);
      const wd = w && w.ok ? await w.json().catch(() => null) : null;
      if (!wd || !/^https:\/\//.test(wd.wave_launch_url || "")) return send(res, 502, "Wave est momentanément indisponible. Réessayez dans quelques minutes.", { "Content-Type": "text/plain; charset=utf-8" });
      return send(res, 302, "", { Location: wd.wave_launch_url });
    }
    // --- FedaPay : /pay/<référence> crée la transaction (montant lu dans la base), génère le lien puis redirige ---
    const feda = (m, u, b) => fetch(FEDA_BASE + u, { method: m, headers: { Authorization: "Bearer " + FEDA_KEY, "Content-Type": "application/json" }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(20000) })
      .then(async r => r.ok ? await r.json().catch(() => null) : null).catch(() => null);
    const tx = o => o && (o["v1/transaction"] || o.transaction || o);
    if (p.startsWith("/pay/") && req.method === "GET" && PAY_MODE !== "simulated" && PROVIDER === "fedapay") {
      const who = ip(req); if (locked(who)) return send(res, 429, "Trop d'essais.", { "Content-Type": "text/plain" });
      const lk = await sb("/rest/v1/rpc/server_payment_lookup", { method: "POST", body: JSON.stringify({ p_reference: decodeURIComponent(p.slice(5)) }) });
      if (!lk.data || lk.data.status !== "created") { fail(who); return send(res, 404, "Paiement introuvable ou déjà traité.", { "Content-Type": "text/plain; charset=utf-8" }); }
      const t = tx(await feda("POST", "/transactions", { description: "Abonnement VENDORA " + lk.data.plan_name, amount: Number(lk.data.amount_xof), currency: { iso: "XOF" },
        callback_url: ownBase(req) + "/pay-return/" + encodeURIComponent(lk.data.reference), custom_metadata: { reference: lk.data.reference } }));
      if (t && t.id) { if (txByRef.size > 500) txByRef.clear(); txByRef.set(String(lk.data.reference), String(t.id)); }
      const tk = t && t.id ? await feda("POST", "/transactions/" + encodeURIComponent(t.id) + "/token") : null;
      if (!tk || !/^https:\/\//.test(tk.url || "")) return send(res, 502, "Le service de paiement est momentanément indisponible. Réessayez dans quelques minutes.", { "Content-Type": "text/plain; charset=utf-8" });
      return send(res, 302, "", { Location: tk.url });
    }
    // --- Retour du client après paiement : le serveur REVÉRIFIE auprès de FedaPay (sert aussi quand le webhook n'est pas encore disponible) ---
    if (p.startsWith("/pay-return/") && req.method === "GET" && PROVIDER === "wave") {
      const goto = k => send(res, 302, "", { Location: SITE_URL + "?paiement=" + k });
      const now = Date.now(); fedaHits = fedaHits.filter(x => now - x < 60000); if (fedaHits.length >= 60) return goto("attente"); fedaHits.push(now);
      let ref; try { ref = decodeURIComponent(p.slice(12)); } catch { return goto("erreur"); }
      const w = await fetch(WAVE_BASE + "/v1/checkout/sessions/search?client_reference=" + encodeURIComponent(ref), { headers: { Authorization: "Bearer " + WAVE_KEY }, signal: AbortSignal.timeout(20000) }).catch(() => null);
      const wd = w && w.ok ? await w.json().catch(() => null) : null;
      const list = Array.isArray(wd) ? wd : wd && (wd.result || wd.data || wd.items) || [];
      const s = (Array.isArray(list) ? list : []).find(x => x && x.client_reference === ref && x.payment_status === "succeeded" && x.currency === "XOF");   // Wave a confirmé OUR référence, en XOF
      if (!s) return goto("attente");
      const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "wave", p_event_id: "return-" + String(s.id || ref), p_reference: ref,
        p_amount: Number(s.amount), p_status: "paid", p_txid: String(s.transaction_id || s.id || ""), p_payload: { name: "return", id: s.id } }) });
      return goto(r.status >= 400 ? "attente" : "ok");
    }
    if (p.startsWith("/pay-return/") && req.method === "GET" && PROVIDER === "fedapay") {
      const goto = k => send(res, 302, "", { Location: SITE_URL + "?paiement=" + k });
      const now = Date.now(); fedaHits = fedaHits.filter(x => now - x < 60000); if (fedaHits.length >= 60) return goto("attente"); fedaHits.push(now);
      let ref; try { ref = decodeURIComponent(p.slice(12)); } catch { return goto("erreur"); }
      const qid = new URL(req.url, "http://x").searchParams.get("id");
      const id = /^\d{1,15}$/.test(String(qid)) ? String(qid) : txByRef.get(ref);
      if (!id) return goto("attente");
      const t = tx(await feda("GET", "/transactions/" + id));
      if (!t || !t.id || !t.custom_metadata || t.custom_metadata.reference !== ref) return goto("attente");   // la transaction doit porter NOTRE référence
      const st = String(t.status || "");
      const status = st === "approved" || st === "transferred" ? "paid" : st === "declined" || st === "canceled" || st === "refunded" ? "failed" : "";
      if (!status) return goto("attente");
      const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "fedapay", p_event_id: "tx-" + t.id + "-" + st, p_reference: ref,
        p_amount: Number(t.amount), p_status: status, p_txid: String(t.id), p_payload: { name: "return", id: t.id, status: st } }) });
      return goto(r.status >= 400 ? "attente" : status === "paid" ? "ok" : "erreur");
    }
    if (p === "/webhook/fedapay" && req.method === "POST") {
      if (!FEDA_KEY) return json(res, 404, { error: "Introuvable." });
      const now = Date.now(); fedaHits = fedaHits.filter(x => now - x < 60000); if (fedaHits.length >= 60) return json(res, 429, { error: "Trop de requêtes." }); fedaHits.push(now);
      let ev; try { ev = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "Requête invalide." }); }
      const id = (ev.entity && ev.entity.id) || (ev.data && ev.data.object && ev.data.object.id) || ev.object_id;
      if (!/^transaction\./.test(String(ev.name || ev.type || "")) || !/^\d{1,15}$/.test(String(id))) return json(res, 200, { ok: true, ignored: true });
      const t = tx(await feda("GET", "/transactions/" + id));          // vérité = ce que FedaPay répond à NOTRE clé, pas le contenu du webhook
      if (!t || !t.id) return json(res, 502, { error: "Vérification impossible." });                // FedaPay réessaiera
      const st = String(t.status || ""), ref = t.custom_metadata && t.custom_metadata.reference;
      const status = st === "approved" || st === "transferred" ? "paid" : st === "declined" || st === "canceled" || st === "refunded" ? "failed" : "";
      if (!status || !ref) return json(res, 200, { ok: true, ignored: true });
      const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "fedapay", p_event_id: "tx-" + t.id + "-" + st, p_reference: String(ref),
        p_amount: Number(t.amount), p_status: status, p_txid: String(t.id), p_payload: { name: ev.name, id: t.id, status: st } }) });
      return json(res, r.status >= 400 ? 500 : 200, r.status >= 400 ? { error: "Erreur." } : { ok: true, outcome: r.data && r.data.outcome });
    }
    // --- Paiement SIMULÉ (tests) : désactivé par défaut ---
    if (p.startsWith("/pay-api/") || p.startsWith("/pay/")) {
      if (PAY_MODE !== "simulated") return send(res, 404, "Introuvable", { "Content-Type": "text/plain" });
      if (p.startsWith("/pay/")) return send(res, 200, fs.readFileSync(path.join(PUBLIC, "pay.html")), { "Content-Type": TYPES[".html"] });
      const who = ip(req); if (locked(who)) return json(res, 429, { error: "Trop d'essais." });
      if (p === "/pay-api/info" && req.method === "GET") {
        const r = await sb("/rest/v1/rpc/server_payment_lookup", { method: "POST", body: JSON.stringify({ p_reference: url.searchParams.get("ref") || "" }) });
        if (!r.data) { fail(who); return json(res, 404, { error: "Paiement introuvable." }); } return json(res, 200, r.data);
      }
      if (p === "/pay-api/confirm" && req.method === "POST" && sameOrigin(req)) {
        let b = {}; try { b = JSON.parse(await readBody(req)); } catch {}
        const lk = await sb("/rest/v1/rpc/server_payment_lookup", { method: "POST", body: JSON.stringify({ p_reference: b.reference || "" }) });
        if (!lk.data) { fail(who); return json(res, 404, { error: "Paiement introuvable." }); }
        const ok = b.result !== "failed", id = "sim-" + crypto.randomBytes(8).toString("hex");
        const r = await sb("/rest/v1/rpc/record_provider_payment", { method: "POST", body: JSON.stringify({ p_provider: "simulated", p_event_id: id, p_reference: lk.data.reference,
          p_amount: lk.data.amount_xof, p_status: ok ? "paid" : "failed", p_txid: ok ? id : "", p_payload: { simulated: true } }) });
        return json(res, 200, { outcome: r.data && r.data.outcome });
      }
      return json(res, 404, { error: "Introuvable." });
    }
    if (req.method === "POST" && !sameOrigin(req)) return json(res, 403, { error: "Origine refusée." });

    if (p === "/api/login" && req.method === "POST") {
      const who = ip(req);
      loginFails = loginFails.filter(t => t > Date.now() - 15 * 60000);
      const wait = locked(who) || (loginFails.length >= 10 ? Math.ceil((loginFails[0] + 15 * 60000 - Date.now()) / 60000) : 0);
      if (wait) return json(res, 429, { error: `Trop d'essais. Réessayez dans ${wait} minute(s).` });
      let b = {}; try { b = JSON.parse(await readBody(req)); } catch {}
      const okUser = safeEq(b.user || "", ADMIN_USER), okPass = checkPassword(b.password || "");
      if (!(okUser && okPass)) { fail(who); loginFails.push(Date.now()); return json(res, 401, { error: "Identifiants incorrects." }); }
      fails.delete(who);
      const tok = sign({ u: ADMIN_USER, exp: Date.now() + SESSION_HOURS * 3600e3 });
      return json(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE}=${tok}; HttpOnly${SECURE}; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}` });
    }
    if (p === "/api/logout" && req.method === "POST") return json(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE}=; HttpOnly${SECURE}; SameSite=Strict; Path=/; Max-Age=0` });

    if (p.startsWith("/api/")) {
      if (!readSession(req)) return json(res, 401, { error: "Session expirée. Reconnectez-vous." });
      if (p === "/api/me") return json(res, 200, { ok: true, user: ADMIN_USER });
      if (p === "/api/overview" && req.method === "GET") return json(res, 200, await overview());
      if (p === "/api/users" && req.method === "GET") { const r = await usersView(url.searchParams); return json(res, r.status, r.data); }
      if (p.startsWith("/api/list/") && req.method === "GET") { const r = await listView(p.slice(10), url.searchParams); return json(res, r.status, r.data); }
      // --- Suppression de compte : hors de la liste RPC ordinaire, avec mot de passe redemandé pour supprimer ---
      if (p.startsWith("/api/danger/") && req.method === "POST") {
        let b = {}; try { b = JSON.parse(await readBody(req)); } catch {}
        const email = String(b.email || "").trim();
        if (!email) return json(res, 400, { error: "Écrivez l'adresse e-mail du compte." });
        const call = (name, args) => sb("/rest/v1/rpc/" + name, { method: "POST", body: JSON.stringify(args) });
        const refused = r => json(res, 400, { error: r.status === 404 ? "Fonction absente : exécutez d'abord le script 016 dans Supabase." : (r.data?.message || "Erreur Supabase") });
        if (p === "/api/danger/preview") { const r = await call("admin_account_preview", { p_email: email }); return r.status >= 400 ? refused(r) : json(res, 200, { data: r.data }); }
        if (p === "/api/danger/delete") {
          const who = ip(req), wait = locked(who);
          if (wait) return json(res, 429, { error: `Trop d'essais. Réessayez dans ${wait} minute(s).` });
          if (!checkPassword(b.password || "")) { fail(who); return json(res, 403, { error: "Mot de passe incorrect : rien n'a été supprimé." }); }
          const r = await call("admin_delete_account", { p_email: email, p_reason: String(b.reason || "") });
          if (r.status >= 400) return refused(r);
          const photos = await removePhotos(r.data.store_ids || []);
          return json(res, 200, { data: Object.assign({}, r.data, { photos }) });
        }
        return json(res, 404, { error: "Introuvable." });
      }
      if (p.startsWith("/api/rpc/") && req.method === "POST") {
        const name = p.slice(9);
        if (!RPC_ALLOW.has(name)) return json(res, 404, { error: "Action inconnue." });
        let args = {}; try { args = JSON.parse((await readBody(req)) || "{}"); } catch { return json(res, 400, { error: "Requête invalide." }); }
        if (!args || typeof args !== "object" || Array.isArray(args)) return json(res, 400, { error: "Requête invalide." });
        if (name === "admin_set_payment_link" || name === "admin_set_commission_link") {
          let host = ""; try { const u = new URL(String(args.p_url || "").trim()); if (u.protocol === "https:" && !u.username && !u.password) host = u.hostname.toLowerCase(); } catch {}
          if (!(host === "wave.com" || host.endsWith(".wave.com"))) return json(res, 400, { error: "Ce n'est pas un lien Wave. Collez le lien de paiement créé dans Wave Business (il commence par https://pay.wave.com/)." });
        }
        const r = await sb("/rest/v1/rpc/" + name, { method: "POST", body: JSON.stringify(args) });
        if (r.status >= 400) return json(res, r.status === 404 ? 502 : 400, { error: r.data?.message || "Erreur Supabase", code: r.data?.code });
        return json(res, 200, { data: r.data });
      }
      return json(res, 404, { error: "Introuvable." });
    }

    // fichiers de l'interface (liste fermée)
    const file = p === "/" ? "index.html" : p.slice(1);
    if (!/^[a-z0-9.-]+$/i.test(file) || !fs.existsSync(path.join(PUBLIC, file))) return send(res, 404, "Introuvable", { "Content-Type": "text/plain" });
    return send(res, 200, fs.readFileSync(path.join(PUBLIC, file)), { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  } catch (e) {
    console.error("erreur", e.message);
    return json(res, 500, { error: "Erreur interne." });
  }
});
server.listen(PORT, () => console.log("VENDORA CONTROL prêt sur le port " + PORT));
