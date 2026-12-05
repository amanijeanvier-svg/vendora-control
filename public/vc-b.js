/* VENDORA CONTROL — 3/6 abonnements */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  const render = n => VC.render(n);
  VIEWS.subs = { title: "Abonnements", icon: "✦", async render(root) {
    const [d, info0] = await Promise.all([rpc("admin_subscription_overview"), rpc("get_payment_info").catch(() => ({}))]);
    const info = info0 || {};
    const reload = () => render("subs");
    const x = d.kpis, k = h("div", "grid kpis");
    add(k, kpi("Boutiques", NUM(x.stores), ""), kpi("Essais en cours", NUM(x.trials_active), "15 jours offerts"), kpi("Essais qui finissent", NUM(x.trials_ending_3d), "≤ 3 jours", x.trials_ending_3d ? "warn" : ""),
      kpi("Abonnés payants", NUM(x.paid_active), "", "ok"), kpi("Expirés", NUM(x.expired), "à relancer"), kpi("Sans formule", NUM(x.no_subscription), ""));
    root.append(k);

    const rq = card("Paiements déclarés par les vendeurs", "Vérifiez la réception sur votre téléphone, puis approuvez.");
    rq.append(table(["Boutique", "Formule", "Montant", "Moyen", "Numéro", "Référence", "Date", "Statut", ""], d.requests.map(r => {
      const st = pill(r.status === "pending" ? "À vérifier" : r.status === "approved" ? "Approuvée" : "Refusée", r.status === "pending" ? "warn" : r.status === "approved" ? "ok" : "bad");
      const acts = h("div", "row-actions");
      if (r.status === "pending") {
        acts.append(btn("Approuver", () => act(async () => { if (!confirm(`Confirmez-vous avoir reçu ${XOF(r.amount_xof)} (${r.reference}) ?`)) return; await rpc("admin_review_subscription_request", { p_request: r.id, p_approve: true, p_note: null }); await reload(); }, "Paiement approuvé, formule activée.")),
          btn("Refuser", () => act(async () => { const n = prompt("Motif du refus (visible dans vos notes) :", "Paiement non reçu"); if (n === null) return; await rpc("admin_review_subscription_request", { p_request: r.id, p_approve: false, p_note: n }); await reload(); }, "Demande refusée."), "small danger"));
      }
      return [r.store_name, r.plan_name, XOF(r.amount_xof), METHOD[r.method] || r.method, r.phone, r.reference, DT(r.created_at), st, acts];
    }), "Aucune demande."));
    root.append(rq);

    const sc = card("Boutiques et formules", "Activer, prolonger ou suspendre manuellement.");
    const planOpts = d.plans.filter(p => p.code !== "essai").map(p => [p.code, `${p.name} (${XOF(p.price_xof)})`]);
    const mf = h("div"); mf.hidden = true;
    sc.append(table(["Boutique", "Propriétaire", "Formule", "Statut", "Fin", "Jours", "Produits", ""], d.stores.map(s => {
      const eff = s.eff, tone = eff === "active" ? "ok" : eff === "trialing" ? "info" : eff === "expired" ? "bad" : "";
      return [s.name, s.owner_email, s.plan_name, pill({ trialing: "Essai", active: "Actif", expired: "Expiré", cancelled: "Suspendu" }[eff] || "Aucune", tone), DAY(s.ends_at), s.days_left ?? "—", s.product_count,
        btn("Gérer", () => { mf.hidden = false; mf.replaceChildren(manage(s, planOpts, reload)); mf.scrollIntoView({ behavior: "smooth", block: "nearest" }); })];
    }), "Aucune boutique."), mf);
    root.append(sc);

    const pc = card("Formules et prix", "Vous fixez les prix. Une formule n'est visible des vendeurs que si « Visible » est coché et le prix > 0.");
    pc.append(table(["Code", "Nom", "Prix (FCFA)", "Durée (jours)", "Produits max", "Visible", ""], d.plans.map(p => {
      const n = input("text", p.name), pr = input("number", p.price_xof, { min: 0, step: 1 }), du = input("number", p.duration_days, { min: 1 }), mx = input("number", p.limits?.max_products ?? "", { min: 1, placeholder: "illimité" }), v = input("checkbox"); v.checked = !!p.is_active;
      return [p.code, n, pr, du, mx, v, btn("Enregistrer", () => act(async () => { await rpc("admin_upsert_plan", { p_code: p.code, p_name: n.value, p_price: Number(pr.value), p_duration: Number(du.value), p_max_products: mx.value === "" ? null : Number(mx.value), p_active: v.checked }); await reload(); }, "Formule enregistrée."))];
    })));
    root.append(pc);

    const two = h("div", "grid cols");
    const pay = card("Numéros de paiement affichés aux vendeurs", "Rien n'est affiché tant que vous n'avez rien saisi.");
    const w = input("tel", info.wave || ""), o = input("tel", info.orange_money || ""), m = input("tel", info.mtn_momo || ""), mo = input("tel", info.moov_money || ""), n = input("text", info.note || "", { maxlength: 300 });
    pay.append(form(() => act(async () => { await rpc("admin_set_payment_info", { p_wave: w.value, p_orange: o.value, p_mtn: m.value, p_moov: mo.value, p_note: n.value }); }, "Numéros enregistrés."), field("Wave", w), field("Orange Money", o), field("MTN MoMo", m), field("Moov Money", mo), field("Message", n), submit("Enregistrer")));
    const en = card("Limites de produits", "Éteint par défaut : personne n'est bloqué. Les produits existants ne sont jamais supprimés.");
    const cb = input("checkbox"); cb.checked = !!d.enforce_limits; const lab = h("label"); lab.append(cb, h("span", "", " Appliquer les limites et bloquer les nouvelles publications après la fin de l'essai"));
    en.append(form(() => act(async () => { if (cb.checked && !confirm("Activer les limites ? Les vendeurs dont l'essai est terminé ne pourront plus publier de nouveaux produits.")) { cb.checked = false; return; } await rpc("admin_set_plan_enforcement", { p_enabled: cb.checked }); }, "Réglage enregistré."), lab, submit("Enregistrer")));
    add(two, pay, en); root.append(two);
  } };
  function manage(s, planOpts, reload) {
    const c = card("Gérer : " + s.name, s.owner_email || "");
    const plan = select(planOpts), days = input("number", "", { min: 1, max: 3660, placeholder: "durée de la formule" }), note = input("text", "", { maxlength: 200, placeholder: "ex. Wave reçu le 03/12" });
    const f = form(() => act(async () => { await rpc("admin_set_subscription", { p_store: s.id, p_plan_code: plan.value, p_days: days.value ? Number(days.value) : null, p_note: note.value || null }); await reload(); }, "Formule activée."), field("Formule", plan), field("Jours (vide = durée de la formule)", days), field("Note", note), submit("Activer / prolonger"),
      btn("Suspendre", () => act(async () => { if (!confirm("Suspendre la formule de cette boutique ? Ses produits et données sont conservés.")) return; await rpc("admin_suspend_subscription", { p_store: s.id, p_note: note.value || null }); await reload(); }, "Formule suspendue."), "btn danger"));
    c.append(f); return c;
  }
})();
