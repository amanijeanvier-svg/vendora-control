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
  } };
})();
