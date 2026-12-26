/* V-BOT Intelligence Core 2.0 — moteur déterministe, sans dépendance réseau. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VBotIntelligenceCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const REQUIRED_STORE_FIELDS = [
    ["storeName", "nom de la boutique"],
    ["storeDescription", "description"],
    ["storePhone", "téléphone / WhatsApp"],
    ["storeCity", "ville"]
  ];
  const clean = value => String(value == null ? "" : value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ").replace(/\s+/g, " ").trim();

  function missingStoreFields(values) {
    return REQUIRED_STORE_FIELDS.filter(([id]) => !String(values && values[id] || "").trim())
      .map(([id, label]) => ({ id, label }));
  }

  function classifyIntent(message, role) {
    const q = clean(message);
    if (!q) return { intent: "empty", confidence: 1 };
    if (role === "buyer" && /valider.*commande|passer.*commande|finaliser.*commande|payer.*commande|paiement.*commande/.test(q)) return { intent: "checkout", confidence: .95 };
    if (role === "buyer" && /marketplace|marche|catalogue/.test(q)) return { intent: "search", confidence: .9 };
    if (role === "seller" && /vendre sur vendora|voir comme acheteur/.test(q)) return { intent: "marketplace", confidence: .9 };
    if (role === "seller" && /comment.*stock|gerer.*stock|organiser.*stock/.test(q)) return { intent: "advice", confidence: .9 };
    if (role === "buyer" && /mes commandes|ma commande|suivre.*commande|commande.*suivre/.test(q)) return { intent: "track", confidence: .92 };
    if (role === "seller" && /mes commandes|nouvelle commande|commande recue|commande arrivee/.test(q)) return { intent: "orders", confidence: .92 };
    const rules = [
      ["add_product", /(ajouter|creer|publier|nouveau).{0,30}(produit|article)|(produit|article).{0,30}(ajout|creer|publier)|photo.*produit/],
      ["view_store", /(voir|visiter|visite|ouvrir|regarder).{0,12}(ma|mon) (boutique|magasin)/],
      ["products", /mes produits|liste.*produit|gerer.*produit|catalogue.*vendeur|voir.*produit/],
      ["stock", /stock|rupture|quantite.*produit/],
      ["checkout", /valider.*commande|passer.*commande|finaliser.*commande/],
      ["track", /suivre|suivi|numero.*commande/],
      ["reputation", /reputation|avis|note.*boutique/],
      ["orders", /commande|commandes|reservation|reservations|livraison|confirmer.*client/],
      ["store", /boutique|magasin|telephone|whatsapp|ville|description|informations.*boutique/],
      ["advice", /attirer.*client|faire.*connaitre|fideliser|augmenter.*vente|augmenter.*panier|vendre.*plus|fixer.*prix|calculer.*(marge|benefice)|prix.*achat|cout.*achat|strategie|impaye|annulation|conseil|comment.*(client|prix|vente|present|paiement|panier)/],
      ["customers", /mes clients|liste.*client|coordonnees.*client|prospect/],
      ["subscription", /abonnement|formule|business|essentiel|commission|payer/],
      ["stats", /statistique|chiffre.*affaire|ventes|benefice|marge|panier moyen|performance/],
      ["account", /mon compte|adresse email|connexion|deconnexion/],
      ["settings", /parametre|reglage/],
      ["studio", /publicite|publicitaire|promotion|publier.*reseaux|instagram|tiktok/],
      ["assistant", /assistant commercial|conseiller commercial/],
      ["marketplace", /marketplace|voir.*comme.*acheteur|lien.*boutique/],
      ["guide", /guide|visite|decouvrir|comment.*fonctionne|aide|accompagne/],
      ["search", /recherche|chercher|rechercher|trouver.*(produit|boutique)|catalogue|acheter/],
      ["cart", /panier/],
      ["sell", /vendre|vendeur|commercant|ouvrir.*boutique/]
    ];
    for (const [intent, pattern] of rules) {
      if (pattern.test(q)) {
        const buyerOnly = ["search", "cart", "checkout", "track", "sell"].includes(intent);
        const sellerOnly = ["view_store", "add_product", "products", "stock", "orders", "store", "customers", "subscription", "stats", "reputation", "account", "settings", "studio", "assistant", "marketplace", "advice"].includes(intent);
        if (buyerOnly && role === "seller") return { intent: "unsupported_context", requested: intent, confidence: .75 };
        if (sellerOnly && role === "buyer") return { intent: "unsupported_context", requested: intent, confidence: .75 };
        return { intent, confidence: .88 };
      }
    }
    return { intent: "unknown", confidence: 0 };
  }

  function decidePrompt(context) {
    if (!context || context.blocked || context.modalOpen || context.typing || context.guideActive) return null;
    if (context.criticalError) return { key: "critical-error", priority: 100, message: "Une opération vient de rencontrer un problème. Je peux t'aider à identifier l'étape concernée.", action: "help-error" };
    if (context.newOrder) return { key: "new-order", priority: 90, message: "Une nouvelle commande est arrivée. Veux-tu l'ouvrir pour vérifier les détails et choisir la suite ?", action: "open-orders" };
    if (context.role === "seller" && context.page === "dashboard" && context.missingStore && context.missingStore.length) {
      return { key: "store-incomplete", priority: 70, message: "J'ai repéré des informations manquantes dans ta boutique : " + context.missingStore.join(", ") + ". Je peux t'emmener directement au premier champ à compléter.", action: "complete-store" };
    }
    if (context.role === "seller" && context.page === "products" && context.productCount === 0 && !context.productFiltered) {
      return { key: "no-products", priority: 50, message: "Ton catalogue ne contient encore aucun produit affiché. Je peux ouvrir l'espace Produits et te montrer où commencer.", action: "add-product" };
    }
    return null;
  }

  return Object.freeze({ REQUIRED_STORE_FIELDS, clean, missingStoreFields, classifyIntent, decidePrompt });
});
