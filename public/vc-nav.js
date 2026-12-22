/* VENDORA CONTROL — 6/6 navigation (à charger en dernier) */
(function () {
  "use strict";
  const VC = window.VC, { $, XOF, NUM, DAY, DT, METHOD, h, add, call, rpc, toast, act, kpi, pill, table, card, btn, field, input, select, form, submit, VIEWS } = VC;
  /* ---------- navigation ---------- */
  if (!VIEWS.grades) VIEWS.grades = { title: "Grades & BUSINESS", icon: "★", async render(root) { root.append(card("Écran non chargé", "", h("p", "msg", "Le fichier vc-d.js du serveur est ancien ou a une erreur. Écrans chargés : " + Object.keys(VIEWS).join(", ")))); } };
  const ORDER = ["overview", "subs", "links", "pay", "grades", "stores", "orders", "products", "users", "comm", "fin", "sys"].filter(k => VIEWS[k]);
  let current = "overview";
  async function render(name) {
    current = name; const v = VIEWS[name];
    $("title").textContent = v.title; document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === name));
    $("side").classList.remove("open"); const root = $("view"); root.replaceChildren(h("p", "muted", "Chargement…"));
    try { const tmp = h("div"); await v.render(tmp); if (current === name) root.replaceChildren(...tmp.childNodes); }
    catch (e) { if (current === name) root.replaceChildren(card("Information indisponible", "", h("p", "msg", e.message || "Erreur"))); }
  }
  function buildNav() { const n = $("nav"); n.replaceChildren(); n.dataset.stamp = "nav-2026-12-05c"; ORDER.forEach(k => { const b = h("button", "", "", { type: "button", "data-v": k }); b.append(h("span", "", VIEWS[k].icon), h("span", "", VIEWS[k].title)); b.addEventListener("click", () => render(k)); n.append(b); }); n.append(h("p", "muted", "Écran v2026-12-05c · " + Object.keys(VIEWS).length + " écrans")); }
  function showApp() { $("login").hidden = true; $("app").hidden = false; buildNav(); render(current); }
  function showLogin() { $("app").hidden = true; $("login").hidden = false; $("lPass").value = ""; }
  $("loginForm").addEventListener("submit", async ev => { ev.preventDefault(); $("lMsg").textContent = ""; try { await call("/api/login", { user: $("lUser").value, password: $("lPass").value }); showApp(); } catch (e) { $("lMsg").textContent = e.message; } });
  $("logout").addEventListener("click", async () => { await call("/api/logout", {}).catch(() => {}); showLogin(); });
  $("refresh").addEventListener("click", () => render(current));
  $("burger").addEventListener("click", () => $("side").classList.toggle("open"));
  VC.render = render; VC.showLogin = showLogin;
  call("/api/me").then(showApp).catch(showLogin);
})();
