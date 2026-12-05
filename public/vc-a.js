/* VENDORA CONTROL — 2/6 aperçu */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  const render = n => VC.render(n);
  function chart(series) {
    const NS = "http://www.w3.org/2000/svg", W = 720, H = 210, pl = 8, pb = 22, pt = 10;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "chart"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Commandes et ventes sur 30 jours");
    const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const defs = el("defs", {}), g = el("linearGradient", { id: "bg", x1: 0, y1: 0, x2: 0, y2: 1 });
    g.append(el("stop", { offset: 0, "stop-color": "#22d3ee" }), el("stop", { offset: 1, "stop-color": "#8b5cf6" })); defs.append(g); svg.append(defs);
    const maxS = Math.max(1, ...series.map(s => s.sales)), maxO = Math.max(1, ...series.map(s => s.orders));
    const bw = (W - pl * 2) / series.length;
    for (let i = 1; i <= 3; i++) { const y = pt + (H - pb - pt) * i / 4; svg.append(el("line", { x1: pl, x2: W - pl, y1: y, y2: y, stroke: "rgba(148,163,184,.12)" })); }
    series.forEach((s, i) => {
      const hh = (H - pb - pt) * s.sales / maxS;
      const r = el("rect", { x: pl + i * bw + 2, y: H - pb - hh, width: Math.max(2, bw - 4), height: Math.max(hh, s.sales ? 2 : 0), rx: 3, fill: "url(#bg)", opacity: .85 });
      const t = el("title", {}); t.textContent = `${DAY(s.date)} : ${s.orders} commande(s), ${XOF(s.sales)} livrés`; r.append(t); svg.append(r);
    });
    svg.append(el("polyline", { fill: "none", stroke: "#fbbf24", "stroke-width": 2, points: series.map((s, i) => `${pl + i * bw + bw / 2},${H - pb - (H - pb - pt) * s.orders / maxO}`).join(" ") }));
    [0, 14, 29].forEach(i => { if (series[i]) { const t = el("text", { x: pl + i * bw, y: H - 6 }); t.textContent = DAY(series[i].date).slice(0, 5); svg.append(t); } });
    return svg;
  }

  VIEWS.overview = { title: "Aperçu", icon: "◈", async render(root) {
    const [o, subs] = await Promise.all([call("/api/overview"), rpc("admin_subscription_overview").catch(() => null)]);
    const c = o.counts, k = h("div", "grid kpis");
    add(k, kpi("Utilisateurs", NUM(c.profiles), "comptes"), kpi("Boutiques", NUM(c.stores), "commerçants"), kpi("Produits", NUM(c.products), "publiés ou non"),
      kpi("Commandes", NUM(c.orders), "au total"), kpi("En attente", NUM(c.pending), "à traiter", c.pending ? "warn" : ""), kpi("Livrées", NUM(c.delivered), "terminées", "ok"));
    root.append(k);
    const cols = h("div", "grid cols");
    const ch = card("Activité sur 30 jours", "Barres : ventes livrées (FCFA) · ligne : nombre de commandes");
    ch.append(o.series.length ? chart(o.series) : h("p", "muted", "Données indisponibles."));
    const sc = card("Abonnements", "Essais et formules");
    if (subs) { const g = h("div", "grid kpis"); const x = subs.kpis; add(g, kpi("Essais en cours", NUM(x.trials_active), ""), kpi("Essais qui finissent", NUM(x.trials_ending_3d), "≤ 3 jours", x.trials_ending_3d ? "warn" : ""), kpi("Abonnés payants", NUM(x.paid_active), "", "ok"), kpi("Paiements à vérifier", NUM(x.pending_requests), "", x.pending_requests ? "warn" : "")); sc.append(g); }
    else sc.append(h("p", "muted", "Module abonnements indisponible (migration 008 ?)."));
    add(cols, ch, sc); root.append(cols);
    root.append(h("p", "muted", "Généré le " + DT(o.generatedAt) + ". Les revenus affichés ailleurs sont des chiffres réels saisis ou calculés, jamais estimés."));
  } };
})();
