/* VENDORA CONTROL — demandes de paiement par lien (chargé avant vc-nav.js) */
(function () {
  "use strict";
  const VC = window.VC, { XOF, NUM, DT, h, add, rpc, act, kpi, pill, table, card, btn, field, input, form, submit, VIEWS } = VC;
  const ST = { requested: ["À traiter : créer le lien", "warn"], link_sent: ["Lien envoyé", ""], paid_declared: ["Paiement annoncé", "warn"], activated: ["Activé", "ok"], rejected: ["Refusé", ""], cancelled: ["Annulé", ""] };
  VIEWS.links = { title: "Demandes de paiement", icon: "🔗", async render(root) {
    const L = await rpc("admin_payment_link_requests"), g = h("div", "grid kpis"), cnt = s => L.filter(x => x.status === s).length;
    add(g, kpi("À traiter", NUM(cnt("requested")), "lien de paiement à créer", cnt("requested") ? "warn" : ""), kpi("Paiements annoncés", NUM(cnt("paid_declared")), "à vérifier puis activer", cnt("paid_declared") ? "warn" : ""),
      kpi("Liens envoyés", NUM(cnt("link_sent")), "en attente du vendeur"), kpi("Activés", NUM(cnt("activated")), "au total", "ok"));
    root.append(g);
    const help = card("Comment ça marche", "1) Un vendeur choisit une formule. 2) Vous créez un lien de paiement Wave pour ce montant, en écrivant la référence (ex. VL-AB12CD) dans le motif, et vous le collez ici. 3) Le vendeur paie puis touche « J'ai payé ». 4) Vous vérifiez dans Wave que l'argent est bien arrivé, puis vous touchez « Activer en un clic ».");
    root.append(help);
    const open = L.filter(x => ["requested", "link_sent", "paid_declared"].includes(x.status));
    const c1 = card("En cours", "Les plus urgentes en premier.");
    if (!open.length) c1.append(h("p", "muted", "Aucune demande en cours."));
    open.forEach(x => {
      const box = h("div", "card"), t = h("p", "", "");
      t.append(h("strong", "", x.store_name + (x.city ? " · " + x.city : "")), document.createTextNode("  "), pill(ST[x.status][0], ST[x.status][1]));
      box.append(t, h("p", "muted", x.plan_name + " · " + XOF(x.amount_xof) + " · Réf. " + x.reference + " · " + (x.owner_email || "") + " · " + DT(x.created_at)));
      if (x.payer_note) box.append(h("p", "", "Note du vendeur : " + x.payer_note));
      if (x.status !== "paid_declared") {
        const u = input("url", x.payment_url || "", { placeholder: "https://pay.wave.com/…", maxlength: 600, required: "" });
        box.append(form(() => act(async () => { await rpc("admin_set_payment_link", { p_id: x.id, p_url: u.value.trim() }); VC.render("links"); }, "Lien enregistré : le vendeur le voit."), field("Lien de paiement Wave", u), submit(x.status === "link_sent" ? "Modifier le lien" : "Envoyer le lien")));
      } else box.append(h("p", "muted", "Lien : " + (x.payment_url || "—")));
      if (x.status === "paid_declared" || x.status === "link_sent") {
        const row = h("div", "row-actions");
        row.append(btn(x.status === "paid_declared" ? "Activer en un clic" : "Activer (argent déjà reçu)", () => act(async () => { if (!confirm("Avez-vous vérifié dans Wave que " + XOF(x.amount_xof) + " (réf. " + x.reference + ") sont bien arrivés ?")) return; await rpc("admin_decide_payment_link", { p_id: x.id, p_activate: true, p_note: null }); VC.render("links"); }, "Abonnement activé."), "btn primary"),
          btn("Refuser", () => act(async () => { const n = prompt("Raison du refus (visible seulement par vous) :", "Paiement non reçu"); if (n === null) return; await rpc("admin_decide_payment_link", { p_id: x.id, p_activate: false, p_note: n }); VC.render("links"); }, "Demande refusée.")));
        box.append(row);
      }
      c1.append(box);
    });
    const c2 = card("Historique");
    c2.append(table(["Date", "Boutique", "Formule", "Montant", "Réf.", "Statut"], L.filter(x => !open.includes(x)).map(x => [DT(x.created_at), x.store_name, x.plan_name, XOF(x.amount_xof), x.reference, pill(ST[x.status][0], ST[x.status][1])]), "Rien pour l'instant."));
    root.append(c1, c2);
    try { root.append(...await commissions()); }
    catch (e) { root.append(card("Commissions à encaisser", "", h("p", "msg", "Exécutez d'abord le SQL 014 dans Supabase. (" + (e.message || "erreur") + ")"))); }
  } };

  const CST = { requested: ["À traiter : créer le lien", "warn"], link_sent: ["Lien envoyé", ""], paid_declared: ["Paiement annoncé", "warn"], confirmed: ["Reçu", "ok"], rejected: ["Refusé", ""], cancelled: ["Annulé", ""] };
  async function commissions() {
    const data = await rpc("admin_commission_links"), L = data.requests || [];
    const open = L.filter(x => ["requested", "link_sent", "paid_declared"].includes(x.status));
    const c1 = card("Commissions à encaisser", "Le vendeur demande un lien (ou paie à votre numéro avec la référence). Vérifiez l'argent reçu avant de confirmer.");
    const min = input("number", data.min_amount, { min: 0, step: 50, required: "" });
    c1.append(form(() => act(async () => { await rpc("admin_set_commission_min", { p_amount: Number(min.value) }); VC.render("links"); }, "Montant minimum enregistré."), field("Montant minimum à payer (FCFA)", min), submit("Enregistrer le minimum")));
    if (!open.length) c1.append(h("p", "muted", "Aucune commission en cours de paiement."));
    open.forEach(x => {
      const box = h("div", "card"), t = h("p", "", "");
      t.append(h("strong", "", x.store_name), document.createTextNode("  "), pill(CST[x.status][0], CST[x.status][1]));
      box.append(t, h("p", "muted", XOF(x.amount_xof) + " · Réf. " + x.reference + " · " + (x.owner_email || "") + " · " + DT(x.created_at)));
      if (x.payer_note) box.append(h("p", "", "Note du vendeur : " + x.payer_note));
      if (x.status !== "paid_declared") {
        const u = input("url", x.payment_url || "", { placeholder: "https://pay.wave.com/…", maxlength: 600, required: "" });
        box.append(form(() => act(async () => { await rpc("admin_set_commission_link", { p_id: x.id, p_url: u.value.trim() }); VC.render("links"); }, "Lien enregistré : le vendeur le voit."), field("Lien de paiement Wave", u), submit(x.status === "link_sent" ? "Modifier le lien" : "Envoyer le lien")));
      }
      const row = h("div", "row-actions");
      const decide = async (ok, method) => { await rpc("admin_decide_commission", { p_id: x.id, p_confirm: ok, p_method: method }); VC.render("links"); };
      [["Reçu par Wave", "wave"], ["Reçu par Orange Money", "orange_money"], ["Reçu par MTN", "mtn_momo"]].forEach(m => row.append(btn(m[0], () => act(async () => { if (confirm("Avez-vous vérifié que " + XOF(x.amount_xof) + " (réf. " + x.reference + ") sont bien arrivés ?")) await decide(true, m[1]); }, "Enregistré."), "btn primary")));
      row.append(btn("Refuser", () => act(async () => { if (confirm("Refuser cette demande ? Le montant restera à payer.")) await decide(false, "wave"); }, "Demande refusée.")));
      box.append(row); c1.append(box);
    });
    const c2 = card("Historique des commissions");
    c2.append(table(["Date", "Boutique", "Montant", "Réf.", "Statut"], L.filter(x => !open.includes(x)).map(x => [DT(x.created_at), x.store_name, XOF(x.amount_xof), x.reference, pill(CST[x.status][0], CST[x.status][1])]), "Rien pour l'instant."));
    return [c1, c2];
  }
})();
/* VENDORA CONTROL — espace discret : suppression d'un compte (chargé avant vc-nav.js).
   Il n'apparaît dans aucun menu : touchez 5 fois le logo VENDORA CONTROL. */
(function () {
  "use strict";
  const VC = window.VC, { XOF, NUM, h, add, call, act, card, btn, field, input, form, submit, VIEWS } = VC;

  VIEWS.danger = { title: "Suppression de compte", icon: "⚠", async render(root) {
    const c = card("Supprimer un compte", "Pour un abus, ou à la demande du propriétaire du compte. La suppression est définitive.");
    const email = input("email", "", { placeholder: "adresse@exemple.com", autocomplete: "off", required: "" });
    const out = h("div");
    c.append(form(() => act(async () => {
      out.replaceChildren(h("p", "muted", "Recherche…"));
      try { show(out, (await call("/api/danger/preview", { email: email.value.trim() })).data); }
      catch (e) { out.replaceChildren(); throw e; }
    }), field("E-mail du compte", email), submit("Voir ce qui sera supprimé")), out);
    root.append(c);
  } };

  function show(out, info) {
    out.replaceChildren();
    out.append(h("p", "", "Compte : " + info.email));
    out.append(h("p", "", "Boutique : " + (info.stores.length ? info.stores.join(", ") : "aucune")));
    out.append(h("p", "", NUM(info.products) + " produit(s) · " + NUM(info.orders) + " commande(s) · " + NUM(info.customers) + " client(s) · " + NUM(info.subscriptions) + " abonnement(s)"));
    if (info.open_orders) out.append(h("p", "msg", "Attention : " + info.open_orders + " commande(s) non terminée(s). Des acheteurs attendent peut-être leur colis."));
    if (Number(info.commission_due) > 0) out.append(h("p", "msg", "Attention : commission non reversée de " + XOF(info.commission_due) + "."));
    if (info.is_admin) return out.append(h("p", "msg", "Compte administrateur : suppression impossible."));
    const reason = input("text", "", { placeholder: "Ex. : compte de test, demande du vendeur, fraude", maxlength: 300, required: "", minlength: 3 });
    const confirmEmail = input("email", "", { placeholder: "Retapez l'adresse e-mail", autocomplete: "off", required: "" });
    const password = input("password", "", { autocomplete: "current-password", required: "" });
    out.append(form(() => act(async () => {
      if (confirmEmail.value.trim().toLowerCase() !== String(info.email).toLowerCase()) throw new Error("L'adresse retapée est différente : rien n'a été supprimé.");
      if (!confirm("Supprimer définitivement " + info.email + " et toutes ses données ?")) return;
      const r = (await call("/api/danger/delete", { email: info.email, password: password.value, reason: reason.value.trim() })).data;
      out.replaceChildren(h("p", "", "Compte supprimé : " + r.email + " (" + NUM(r.orders) + " commande(s), " + NUM(r.products) + " produit(s), " + NUM(r.photos.removed) + " photo(s))."));
      if (r.photos.failed) out.append(h("p", "msg", "Certaines photos n'ont pas pu être effacées : supprimez le dossier de la boutique dans Supabase, Storage, product-images."));
    }), field("Raison", reason), field("Retapez l'e-mail", confirmEmail), field("Votre mot de passe VENDORA CONTROL", password), submit("Supprimer définitivement")));
  }

  let taps = 0, timer;
  document.querySelector("#side .brand").addEventListener("click", () => {
    clearTimeout(timer); timer = setTimeout(() => { taps = 0; }, 2500);
    if (++taps >= 5) { taps = 0; VC.render("danger"); }
  });
})();
