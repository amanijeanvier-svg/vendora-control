/* VENDORA CONTROL — 4/6 listes, commissions */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  const render = n => VC.render(n);
  function pagedList(view, title, cols, mapRow) {
    return { title, async render(root) {
      let offset = 0; const limit = 25, box = h("div"); root.append(box);
      const load = async () => {
        const d = await call(`/api/list/${view}?limit=${limit}&offset=${offset}`), c = card(title, `${NUM(d.total)} au total`);
        c.append(table(cols, d.rows.map(mapRow), "Aucune donnée."));
        const pg = h("div", "pager"); add(pg, btn("← Précédent", async () => { offset = Math.max(0, offset - limit); await load(); }), h("span", "muted", `${d.total ? offset + 1 : 0}–${Math.min(offset + limit, d.total)} / ${d.total}`), btn("Suivant →", async () => { if (offset + limit < d.total) { offset += limit; await load(); } }));
        c.append(pg); box.replaceChildren(c);
      }; await load();
    } };
  }
  const OSTAT = { pending: "warn", confirmed: "info", preparing: "info", shipped: "info", delivered: "ok", completed: "ok", cancelled: "bad", rejected: "bad" };
  VIEWS.stores = Object.assign(pagedList("stores", "Boutiques", ["Boutique", "Ville", "Téléphone", "Statut", "Vérifiée", "Créée le"],
    s => [s.name, s.city, s.phone, pill(s.status || "—", s.status === "active" ? "ok" : "warn"), s.verified ? pill("Oui", "ok") : "Non", DAY(s.created_at)]), { icon: "▣" });
  VIEWS.orders = Object.assign(pagedList("orders", "Commandes", ["Référence", "Client", "Téléphone", "Montant", "Statut", "Paiement", "Mode", "Date"],
    o => [o.order_number || String(o.id).slice(0, 8), o.customer_name, o.customer_phone, XOF(o.total_amount), pill(o.status || "—", OSTAT[o.status]), pill(o.payment_status || "—", o.payment_status === "paid" ? "ok" : ""), o.payment_method, DAY(o.created_at)]), { icon: "◫" });
  VIEWS.products = Object.assign(pagedList("products", "Produits", ["Produit", "Prix", "Stock", "Statut", "Mis à jour"],
    p => [p.name, XOF(p.price), p.stock, pill(p.status || "—", p.status === "active" ? "ok" : ""), DAY(p.updated_at)]), { icon: "▤" });
  VIEWS.users = { title: "Utilisateurs", icon: "◉", async render(root) {
    let page = 1; const box = h("div"); root.append(box);
    const load = async () => {
      const d = await call("/api/users?page=" + page), c = card("Utilisateurs", d.total != null ? `${NUM(d.total)} compte(s)` : "");
      c.append(table(["E-mail", "Nom", "Téléphone", "Rôle", "Confirmé", "Inscrit le", "Dernière connexion"], d.rows.map(u => [u.email, u.full_name, u.phone, u.role ? pill(u.role, u.role === "seller" ? "info" : "") : "—", u.confirmed ? pill("Oui", "ok") : pill("Non", "warn"), DAY(u.created_at), DT(u.last_sign_in_at)]), "Aucun utilisateur."));
      const pg = h("div", "pager"); add(pg, btn("← Précédent", async () => { if (page > 1) { page--; await load(); } }), h("span", "muted", "Page " + page), btn("Suivant →", async () => { if (d.rows.length === 50) { page++; await load(); } }));
      c.append(pg); box.replaceChildren(c);
    }; await load();
  } };

  VIEWS.comm = { title: "Commissions", icon: "％", async render(root) {
    const d = await rpc("admin_commission_overview"), st = d.settings || {}, reload = () => render("comm");
    const en = input("checkbox"); en.checked = !!st.enabled; const lab = h("label"); lab.append(en, h("span", "", " Commission active"));
    const rate = input("number", st.rate_percent ?? 0, { min: 0, max: 100, step: 0.1 }), base = select([["items", "Articles (hors livraison)"], ["total", "Total avec livraison"]], st.base || "items");
    const sc = card("Réglage", "Aucun versement n'est automatique : vous enregistrez ce que chaque vendeur vous remet.");
    sc.append(form(() => act(async () => { await rpc("admin_set_commission_settings", { p_enabled: en.checked, p_rate_percent: Number(rate.value), p_base: base.value }); await reload(); }, "Réglage enregistré."), lab, field("Taux (%)", rate), field("Base de calcul", base), submit("Enregistrer")));
    root.append(sc);
    const pay = h("div"); const t = card("Commissions par boutique", "Dû = calculé à la livraison · Reçu = versements que vous avez enregistrés");
    t.append(table(["Boutique", "Dû", "Reçu", "Solde", ""], (d.stores || []).map(r => [r.name, XOF(r.accrued), XOF(r.paid), XOF(r.balance), btn("Enregistrer un versement", () => { pay.replaceChildren(payForm(r, reload)); pay.scrollIntoView({ behavior: "smooth", block: "nearest" }); })]), "Aucune commission enregistrée."), pay);
    root.append(t);
  } };
  function payForm(r, reload) {
    const c = card("Versement reçu de " + r.name), a = input("number", "", { min: 1, step: 1, required: "" }), m = select([["cash", "Espèces"], ["orange_money", "Orange Money"], ["mtn_momo", "MTN MoMo"], ["wave", "Wave"], ["moov_money", "Moov Money"], ["bank", "Banque"]]), ref = input("text", "", { maxlength: 120 });
    c.append(form(() => act(async () => { await rpc("admin_record_commission_payment", { p_store_id: r.store_id, p_amount: Number(a.value), p_method: m.value, p_reference: ref.value || null, p_note: null }); await reload(); }, "Versement enregistré."), field("Montant (FCFA)", a), field("Mode", m), field("Référence", ref), submit("Enregistrer")));
    return c;
  }
})();
