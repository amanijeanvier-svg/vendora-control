/* Raccordement de V-BOT à VENDORA : uniquement des réactions à des résultats déjà confirmés par le serveur. */
(() => {
  "use strict";
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mémoire indisponible */ } };
  const once = (key, everyMs) => { const last = read(key); if (last && Date.now() - last < everyMs) return false; write(key, Date.now()); return true; };
  const busy = () => !window.VBot || window.VBotGuide?.isActive() || window.VBot.isOpen();
  let autoClose = 0;
  function react(run) {
    document.getElementById("vbot-guide-controls")?.remove();
    document.getElementById("vbot-root")?.classList.remove("vbot-reading", "vbot-guiding");
    run();
    clearTimeout(autoClose);
    autoClose = setTimeout(() => { if (!window.VBotGuide?.isActive() && !document.querySelector("#vbot-root.vbot-reading") && !document.querySelector("#vbot-panel:focus-within")) window.VBot?.minimize(); }, 12000);
  }
  const DAY = 864e5;

  window.vbotVendora = {
    /* Après lecture des commandes sur le serveur. La première lecture d'un appareil sert de point de départ. */
    orders(storeId, orders) {
      if (!storeId) return;
      const key = "vbot-etapes-" + storeId;
      const done = orders.some(o => o.status === "completed" || (o.status === "delivered" && o.payment_status === "paid"));
      const now = { order: orders.length > 0, sale: done };
      const before = read(key);
      if (!before) return write(key, now);
      write(key, { order: before.order || now.order, sale: before.sale || now.sale });
      if (now.sale && !before.sale) react(() => window.VBot?.celebrate("Votre toute première vente est confirmée ! Bravo, c'est une grande étape."));
      else if (now.order && !before.order) react(() => window.VBot?.celebrate("Votre première commande est arrivée ! Ouvrez Commandes pour la confirmer."));
    },
    newOrder() { if (!busy()) react(() => window.VBotEvents?.firstOrder()); },
    subscription(sub, storeId) {
      if (!sub || !sub.has_subscription || sub.status === "active" || sub.status === "trialing" || !sub.ends_at || Date.parse(sub.ends_at) > Date.now()) return;
      if (!busy() && once("vbot-expire-" + storeId, DAY)) react(() => window.VBotEvents?.subscriptionExpired());
    },
    paymentPending() { react(() => window.VBotEvents?.paymentPending()); },
    productError(error) {
      const text = String(error && error.message || "");
      if (/Limite de \d+ produits|formule est terminée/i.test(text)) react(() => window.VBot?.say(text, "annoyed"));
      else react(() => window.VBotEvents?.technicalError());
    },
    technicalError() { if (!busy() && once("vbot-erreur", 5 * 60000)) react(() => window.VBotEvents?.technicalError()); },
    store(store) {
      if (!store || !store.id || (store.city && store.phone && store.description)) return;
      const missing = [!store.city && "la ville", !store.phone && "le téléphone", !store.description && "la description"].filter(Boolean).join(", ");
      if (!busy() && once("vbot-boutique-" + store.id, DAY)) react(() => window.VBotEvents?.shopIncomplete({ message: "Il manque : " + missing + "." }));
    }
  };
  document.addEventListener("vendora:payment-pending", () => window.vbotVendora.paymentPending());
  /* Panneau refermé : on quitte le mode lecture. */
  document.addEventListener("click", e => { if (e.target.closest(".vbot-close, #vbot-dismiss, #vbot-dock")) document.getElementById("vbot-root")?.classList.remove("vbot-reading"); });
})();
