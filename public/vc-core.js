/* VENDORA CONTROL — 1/6 noyau */
(function () {
  "use strict";
  const VC = window.VC = { VIEWS: {} };
  const $ = id => document.getElementById(id);
  const XOF = n => (n === null || n === undefined || Number.isNaN(Number(n))) ? "—" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(n)) + " FCFA";
  const NUM = n => n === null || n === undefined ? "—" : new Intl.NumberFormat("fr-FR").format(n);
  const DAY = d => { if (!d) return "—"; const x = new Date(d); return Number.isNaN(x.getTime()) ? "—" : x.toLocaleDateString("fr-FR"); };
  const DT = d => { if (!d) return "—"; const x = new Date(d); return Number.isNaN(x.getTime()) ? "—" : x.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }); };
  const METHOD = { orange_money: "Orange Money", mtn_momo: "MTN MoMo", wave: "Wave", moov_money: "Moov Money", cash: "Espèces", bank: "Banque" };
  function h(tag, cls, text, attrs) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function add(parent, ...kids) { kids.forEach(k => k && parent.append(k)); return parent; }

  /* ---------- appels serveur ---------- */
  async function call(path, body) {
    const opts = body === undefined ? { headers: { Accept: "application/json" } } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    const r = await fetch(path, { ...opts, credentials: "same-origin", cache: "no-store" });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== "/api/login") { VC.showLogin(); throw new Error(data.error || "Session expirée."); }
    if (!r.ok) throw new Error(data.error || "Erreur");
    return data;
  }
  const rpc = async (name, args) => (await call("/api/rpc/" + name, args || {})).data;
  let toastTimer;
  function toast(text, bad) { const t = $("msg"); t.textContent = text; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 5000); }
  async function act(fn, ok) { try { const r = await fn(); if (ok) toast(ok); return r === undefined ? true : r; } catch (e) { toast(e.message || "Erreur", true); return false; } }

  /* ---------- composants ---------- */
  function kpi(label, value, hint, tone) { const k = h("article", "kpi" + (tone ? " " + tone : "")); return add(k, h("span", "", label), h("strong", "", value), h("small", "", hint || "")); }
  function pill(text, tone) { return h("span", "pill" + (tone ? " " + tone : ""), text); }
  function table(cols, rows, empty) {
    const w = h("div", "tw"), t = h("table"), hd = h("thead"), tr = h("tr");
    cols.forEach(c => tr.append(h("th", "", c))); hd.append(tr); t.append(hd);
    const b = h("tbody");
    if (!rows.length) { const r = h("tr"), td = h("td", "empty", empty || "Aucune donnée."); td.colSpan = cols.length; r.append(td); b.append(r); }
    rows.forEach(cells => { const r = h("tr"); cells.forEach(c => { const td = h("td"); if (c instanceof Node) td.append(c); else td.textContent = c === null || c === undefined || c === "" ? "—" : String(c); r.append(td); }); b.append(r); });
    t.append(b); w.append(t); return w;
  }
  function card(title, sub, ...extra) { const c = h("section", "card"), hd = h("div", "card-head"); add(hd, add(h("div"), h("h2", "", title), sub ? h("p", "", sub) : null)); extra.forEach(x => hd.append(x)); c.append(hd); return c; }
  function btn(label, fn, cls) { const b = h("button", "btn " + (cls || "small"), label, { type: "button" }); b.addEventListener("click", async () => { b.disabled = true; try { await fn(b); } finally { b.disabled = false; } }); return b; }
  function field(label, input) { const l = h("label"); l.append(h("span", "", label), input); return l; }
  function input(type, value, extra) { const i = h("input"); i.type = type; if (value !== undefined && value !== null) i.value = value; if (extra) for (const k in extra) i.setAttribute(k, extra[k]); return i; }
  function select(options, value) { const s = h("select"); options.forEach(([v, l]) => { const o = h("option", "", l); o.value = v; s.append(o); }); if (value !== undefined) s.value = value; return s; }
  function form(onSubmit, ...kids) { const f = h("form", "form"); kids.forEach(k => f.append(k)); f.addEventListener("submit", async ev => { ev.preventDefault(); const sb = f.querySelector("button[type=submit]"); if (sb) sb.disabled = true; try { await onSubmit(); } finally { if (sb) sb.disabled = false; } }); return f; }
  const submit = label => h("button", "btn primary", label, { type: "submit" });
  Object.assign(VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit });
})();
