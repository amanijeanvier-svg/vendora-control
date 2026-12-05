(function () {
  "use strict";
  const ref = decodeURIComponent(location.pathname.split("/").pop() || ""), $ = id => document.getElementById(id);
  const say = t => { $("msg").textContent = t; };
  fetch("/pay-api/info?ref=" + encodeURIComponent(ref), { cache: "no-store" }).then(r => r.json()).then(d => {
    if (d.error) { $("info").textContent = d.error; return; }
    $("info").textContent = d.store_name + " — formule " + d.plan_name + " — " + Number(d.amount_xof).toLocaleString("fr-FR") + " FCFA (" + d.status + ")";
    if (d.status === "created") $("btns").hidden = false;
  }).catch(() => { $("info").textContent = "Erreur réseau."; });
  async function go(result) {
    say("Traitement…");
    const r = await fetch("/pay-api/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: ref, result }) }).then(x => x.json()).catch(() => ({}));
    $("btns").hidden = true;
    say(r.outcome === "activated" ? "Paiement confirmé. Votre abonnement est activé : vous pouvez fermer cette page." : r.outcome === "failed" ? "Paiement refusé." : "Résultat : " + (r.outcome || "erreur"));
  }
  $("ok").addEventListener("click", () => go("paid")); $("ko").addEventListener("click", () => go("failed"));
})();
