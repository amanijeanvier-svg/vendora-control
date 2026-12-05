/* VENDORA CONTROL — 5/6 finances, système */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  const render = n => VC.render(n);
  VIEWS.fin = { title: "Finances", icon: "₣", async render(root) {
    const iso = d => d.toISOString().slice(0, 10), t = new Date(), f0 = new Date(); f0.setDate(f0.getDate() - 29);
    const from = input("date", iso(f0)), to = input("date", iso(t)), box = h("div"), fp = form(() => load(), field("Du", from), field("Au", to), submit("Afficher"),
      btn("Sauvegarde (JSON)", () => act(async () => { const b = await rpc("admin_export_backup"); const a = h("a", "", "", { download: "vendora-sauvegarde-" + iso(new Date()) + ".json", href: URL.createObjectURL(new Blob([JSON.stringify(b, null, 1)], { type: "application/json" })) }); document.body.append(a); a.click(); a.remove(); }, "Sauvegarde téléchargée. Gardez-la hors de l'application."), "btn"));
    const per = card("Période", "Chiffres réels uniquement : commandes livrées, versements enregistrés, dépenses saisies."); per.append(fp); root.append(per, box);
    async function load() {
      const d = await rpc("admin_finance_overview", { p_from: from.value, p_to: to.value }), k = h("div", "grid kpis");
      add(k, kpi("Ventes livrées", XOF(d.marketplace_sales), d.delivered_orders + " commande(s)"), kpi("Commissions dues", XOF(d.commissions_accrued), "période"), kpi("Commissions reçues", XOF(d.commissions_received), "versements enregistrés", "ok"),
        kpi("Reste à recevoir", XOF(d.commissions_outstanding), "toutes périodes", d.commissions_outstanding > 0 ? "warn" : ""), kpi("Dépenses", XOF(d.expenses), "saisies par vous"), kpi("Bénéfice", XOF(d.estimated_profit), "reçu − dépenses"), kpi("À réinvestir", XOF(d.reinvest_amount), d.reinvest_percent + " % du bénéfice"));
      const rp = input("number", d.reinvest_percent, { min: 0, max: 100, step: 1 }), c1 = card("Réinvestissement");
      c1.append(form(() => act(async () => { await rpc("admin_set_reinvest_percent", { p_percent: Number(rp.value) }); await load(); }, "Enregistré."), field("Part du bénéfice à réinvestir (%)", rp), submit("Enregistrer")));
      const lb = input("text", "", { maxlength: 120, required: "" }), am = input("number", "", { min: 1, step: 1, required: "" }), ct = select([["hosting", "Hébergement / domaine"], ["marketing", "Marketing"], ["tools", "Outils"], ["legal", "Juridique"], ["transport", "Transport"], ["other", "Autre"]]), dt = input("date", iso(new Date()));
      const c2 = card("Dépenses"); c2.append(form(() => act(async () => { await rpc("admin_add_expense", { p_label: lb.value, p_category: ct.value, p_amount: Number(am.value), p_spent_at: dt.value || null, p_note: null }); await load(); }, "Dépense ajoutée."), field("Dépense", lb), field("Montant (FCFA)", am), field("Catégorie", ct), field("Date", dt), submit("Ajouter")),
        table(["Date", "Dépense", "Montant", ""], (d.recent_expenses || []).map(x => [DAY(x.spent_at), x.label, XOF(x.amount), btn("Supprimer", () => act(async () => { if (!confirm("Supprimer cette dépense ?")) return; await rpc("admin_delete_expense", { p_id: x.id }); await load(); }, "Dépense supprimée."), "small danger")]), "Aucune dépense sur la période."));
      box.replaceChildren(k, c1, c2);
    }
    await load();
  } };

  VIEWS.sys = { title: "Système", icon: "⚙", async render(root) {
    const c = card("Connexion à Supabase", "Test en direct avec la clé secrète du serveur."), out = h("div");
    const run = async () => { out.replaceChildren(h("p", "muted", "Test en cours…")); try { const w = await rpc("ctl_whoami"); out.replaceChildren(add(h("div", "grid kpis"), kpi("Serveur reconnu comme administrateur", w.is_admin ? "Oui" : "NON", w.is_admin ? "tout fonctionne" : "migration 009a manquante ou clé incorrecte", w.is_admin ? "ok" : "warn"), kpi("Comptes admin dans la table", NUM(w.comptes_admin_en_table), "doit être 0 : votre compte est un compte simple"))); } catch (e) { out.replaceChildren(h("p", "msg", "Échec : " + e.message)); } };
    c.append(btn("Tester maintenant", run, "btn primary"), out); root.append(c); await run();
  } };
})();

/* VENDORA CONTROL — grades et certification BUSINESS (chargé avant vc-nav.js) */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, h, add, rpc, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  const ACT = { grade_override: "Grade corrigé", grade_override_clear: "Correction annulée", cert_suspend: "Certification suspendue", cert_reactivate: "Certification réactivée" };
  VIEWS.grades = { title: "Grades & BUSINESS", icon: "★", async render(root) {
    const d = await rpc("admin_seller_grades"), S = d.sellers || [], box = h("div");
    const k = h("div", "grid kpis");
    add(k, kpi("Vendeurs notés", NUM(S.length), "boutiques actives"), kpi("Certifiés BUSINESS", NUM(S.filter(x => x.is_business).length), "abonnement BUSINESS actif", "ok"),
      kpi("Suspendus", NUM(S.filter(x => x.cert_suspended).length), "certification retirée par l'admin", S.some(x => x.cert_suspended) ? "warn" : ""), kpi("Grades corrigés", NUM(S.filter(x => x.overridden).length), "correction exceptionnelle"));
    const st = d.settings || {}, mn = input("number", st.min_order_amount ?? 1000, { min: 0, step: 100 }), mx = input("number", st.max_per_buyer_30d ?? 3, { min: 1, max: 50, step: 1 });
    const c0 = card("Règles anti fausses commandes", "Une vente compte si la commande est livrée ET payée, au-dessus du montant minimum, et dans la limite par acheteur sur 30 jours. Les achats du vendeur sur sa propre boutique ne comptent jamais.");
    c0.append(form(() => act(async () => { await rpc("admin_set_grade_settings", { p_min_order_amount: Number(mn.value), p_max_per_buyer: Number(mx.value) }); VC.render("grades"); }, "Règles enregistrées."), field("Montant minimum d'une commande (FCFA)", mn), field("Ventes max. comptées par acheteur / 30 jours", mx), submit("Enregistrer")));
    const rows = S.map(x => [x.store_name, h("span", "", x.grade + "/100" + (x.overridden ? " (corrigé)" : "")), x.category, NUM(x.valid_sales), x.reliability == null ? "—" : String(x.reliability),
      x.is_business ? pill("BUSINESS", "ok") : x.cert_suspended ? pill("Suspendu", "warn") : pill("Non", ""), x.business_ends ? DAY(x.business_ends) : "—",
      btn("Gérer", () => manage(x), "small")]);
    const c1 = card("Vendeurs", "Le grade est calculé automatiquement sur les ventes validées. La fiabilité est un coefficient de 0,8 à 1 (1 = aucun problème ou pas d'historique).");
    c1.append(table(["Boutique", "Grade", "Catégorie", "Ventes validées", "Fiabilité", "BUSINESS", "Expire le", ""], rows, "Aucun vendeur."));
    root.append(k, c0, c1, box);
    function manage(x) {
      const g = input("number", x.grade, { min: 1, max: 100, step: 1 }), r1 = input("text", "", { maxlength: 300 }), r2 = input("text", "", { maxlength: 300 }), hist = h("div");
      const c = card("Gérer : " + x.store_name, "Toute action demande une justification (10 caractères minimum) et est enregistrée dans l'historique.");
      c.append(form(() => act(async () => { await rpc("admin_set_grade_override", { p_store_id: x.store_id, p_grade: Number(g.value), p_reason: r1.value }); VC.render("grades"); }, "Grade corrigé."),
        field("Nouveau grade (1 à 100)", g), field("Justification", r1), submit("Corriger le grade")),
        btn("Revenir au grade calculé", () => act(async () => { await rpc("admin_set_grade_override", { p_store_id: x.store_id, p_grade: null, p_reason: r1.value }); VC.render("grades"); }, "Grade recalculé."), "btn"),
        h("hr"), form(() => act(async () => { await rpc("admin_set_certification", { p_store_id: x.store_id, p_suspended: !x.cert_suspended, p_reason: r2.value }); VC.render("grades"); }, x.cert_suspended ? "Certification réactivée." : "Certification suspendue."),
          field(x.cert_suspended ? "Justification de la réactivation" : "Justification de la suspension", r2), submit(x.cert_suspended ? "Réactiver la certification" : "Suspendre la certification")), hist);
      box.replaceChildren(c);
      rpc("admin_grade_log", { p_store_id: x.store_id }).then(l => hist.replaceChildren(h("h4", "", "Historique"), table(["Date", "Action", "Avant → après", "Justification"], (l || []).map(e => [DT(e.created_at), ACT[e.action] || e.action, (e.old_value ?? "—") + " → " + (e.new_value ?? "—"), e.reason]), "Aucun historique.")));
      c.scrollIntoView({ behavior: "smooth" });
    }
  } };
})();

/* VENDORA CONTROL — paiements en ligne (chargé avant vc-nav.js) */
(function () {
  "use strict";
  const VC = window.VC, { XOF, NUM, DT, h, add, rpc, kpi, pill, table, card, VIEWS } = VC;
  const ST = { paid: ["Payé", "ok"], created: ["En attente", "warn"], failed: ["Refusé", "bad"], expired: ["Expiré", ""], cancelled: ["Annulé", ""] };
  const OUT = { amount_mismatch: "Montant différent de la formule : non activé", unknown_reference: "Référence inconnue", missing_txid: "Identifiant de transaction manquant", failed: "Refusé par le prestataire" };
  VIEWS.pay = { title: "Paiements", icon: "₣", async render(root) {
    const d = await rpc("admin_payments_overview"), k = d.kpis || {}, g = h("div", "grid kpis");
    add(g, kpi("Paiements reçus", NUM(k.paid_count), "abonnements payés en ligne", "ok"), kpi("Total encaissé", XOF(k.paid_total), "paiements en ligne confirmés"), kpi("En attente", NUM(k.waiting), "liens ouverts, non payés"), kpi("Anomalies", NUM(k.problems), "à vérifier ci-dessous", k.problems > 0 ? "warn" : ""));
    const c1 = card("Paiements en ligne", "Chaque paiement confirmé active la formule automatiquement. Aucune action manuelle n'est nécessaire.");
    c1.append(table(["Date", "Boutique", "Formule", "Montant", "Statut", "Réf.", "Note"], (d.payments || []).map(x => [DT(x.created_at), x.store_name, x.plan_name, XOF(x.amount_xof), pill((ST[x.status] || [x.status, ""])[0], (ST[x.status] || [0, ""])[1]), x.reference, x.note || ""]), "Aucun paiement en ligne pour le moment."));
    const c2 = card("Anomalies", "Paiements reçus mais refusés par les contrôles (montant faux, référence inconnue…). Rien n'a été activé.");
    c2.append(table(["Date", "Prestataire", "Référence", "Problème"], (d.problems || []).map(x => [DT(x.created_at), x.provider, x.reference || "—", OUT[x.outcome] || x.outcome]), "Aucune anomalie."));
    root.append(g, c1, c2);
  } };
})();
