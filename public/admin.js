    return svg;
  }

  /* ---------- vues ---------- */
  const VIEWS = {};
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

  VIEWS.subs = { title: "Abonnements", icon: "✦", async render(root) {
    const [d, info] = await Promise.all([rpc("admin_subscription_overview"), rpc("get_payment_info").catch(() => ({}))]);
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
    const cb = input("checkbox"); cb.checked = !!d.enforce_limits; const lab = h("label"); lab.append(cb, h("span", "", " Appliquer les limites et bloquer les nouvelles publications après la fin de l'essai"));    en.append(form(() => act(async () => { if (cb.checked && !confirm("Activer les limites ? Les vendeurs dont l'essai est terminé ne pourront plus publier de nouveaux produits.")) { cb.checked = false; return; } await rpc("admin_set_plan_enforcement", { p_enabled: cb.checked }); }, "Réglage enregistré."), lab, submit("Enregistrer")));
    add(two, pay, en); root.append(two);
  } };
  function manage(s, planOpts, reload) {
    const c = card("Gérer : " + s.name, s.owner_email || "");
    const plan = select(planOpts), days = input("number", "", { min: 1, max: 3660, placeholder: "durée de la formule" }), note = input("text", "", { maxlength: 200, placeholder: "ex. Wave reçu le 03/12" });
    const f = form(() => act(async () => { await rpc("admin_set_subscription", { p_store: s.id, p_plan_code: plan.value, p_days: days.value ? Number(days.value) : null, p_note: note.value || null }); await reload(); }, "Formule activée."), field("Formule", plan), field("Jours (vide = durée de la formule)", days), field("Note", note), submit("Activer / prolonger"),
      btn("Suspendre", () => act(async () => { if (!confirm("Suspendre la formule de cette boutique ? Ses produits et données sont conservés.")) return; await rpc("admin_suspend_subscription", { p_store: s.id, p_note: note.value || null }); await reload(); }, "Formule suspendue."), "btn danger"));
    c.append(f); return c;
  }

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
              }field("Part du bénéfice à réinvestir (%)", rp), submit("Enregistrer")))  VIEWS.fin = { title: "Finances", icon: "₣", async render(root) {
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

  /* ---------- navigation ---------- */
  const ORDER = ["overview", "subs", "stores", "orders", "products", "users", "comm", "fin", "sys"];
  let current = "overview";
  async function render(name) {
    current = name; const v = VIEWS[name];
    $("title").textContent = v.title; document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === name));
    $("side").classList.remove("open"); const root = $("view"); root.replaceChildren(h("p", "muted", "Chargement…"));
    try { const tmp = h("div"); await v.render(tmp); if (current === name) root.replaceChildren(...tmp.childNodes); }
    catch (e) { if (current === name) root.replaceChildren(card("Information indisponible", "", h("p", "msg", e.message || "Erreur"))); }
  }
  function buildNav() { const n = $("nav"); n.replaceChildren(); ORDER.forEach(k => { const b = h("button", "", "", { type: "button", "data-v": k }); b.append(h("span", "", VIEWS[k].icon), h("span", "", VIEWS[k].title)); b.addEventListener("click", () => render(k)); n.append(b); }); }
  function showApp() { $("login").hidden = true; $("app").hidden = false; buildNav(); render(current); }
  function showLogin() { $("app").hidden = true; $("login").hidden = false; $("lPass").value = ""; }
  $("loginForm").addEventListener("submit", async ev => { ev.preventDefault(); $("lMsg").textContent = ""; try { await call("/api/login", { user: $("lUser").value, password: $("lPass").value }); showApp(); } catch (e) { $("lMsg").textContent = e.message; } });
  $("logout").addEventListener("click", async () => { await call("/api/logout", {}).catch(() => {}); showLogin(); });
  $("refresh").addEventListener("click", () => render(current));
  $("burger").addEventListener("click", () => $("side").classList.toggle("open"));
  call("/api/me").then(showApp).catch(showLogin);
})();
