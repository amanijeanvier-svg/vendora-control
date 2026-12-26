/* V-BOT NEON — compagnon UI, sans accès aux données commerciales */
(() => {
  "use strict";
  if (window.VBot) return;

  const state = { open: false, mood: "happy", timer: null, guide: null, kept: false, restored: false };
  const messages = {
    first_order: ["happy", "Une nouvelle commande vient d'arriver ! Va voir tes commandes."],
    first_sale: ["proud", "Bravo ! Une vente vient d'être enregistrée. Continue comme ça !"],
    subscription_expired: ["serious", "Ton abonnement semble expiré. Consulte la page Abonnement pour connaître les possibilités de renouvellement."],
    payment_pending: ["thinking", "Le paiement est encore en attente de confirmation. Ne considère pas cette opération comme payée tant que VENDORA ne l'a pas confirmée."],
    shop_incomplete: ["thinking", "Ta boutique n'est pas encore complète. Ajoute les informations manquantes pour inspirer confiance."],
    technical_error: ["worried", "Un problème technique a été signalé. Réessaie et, si le problème persiste, contacte l'assistance."],
    product_limit: ["annoyed", "Tu as atteint la limite de produits de ta formule. Consulte tes options d'abonnement ou retire un produit si cette action est disponible."],
    mission_complete: ["proud", "Mission accomplie ! Tu progresses dans VENDORA."]
  };

  function el(tag, attrs={}, content="") {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k,v]) => {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else node.setAttribute(k, v);
    });
    if (content) node.textContent = content;
    return node;
  }
  function ensureUI() {
    if (document.getElementById("vbot-root")) return;
    const root = el("div", {id:"vbot-root", class:"vbot-root"});
    const dock = el("button", {id:"vbot-dock", class:"vbot-dock", type:"button", "aria-label":"Ouvrir V-BOT", "aria-expanded":"false"});
    dock.innerHTML = '<span class="vbot-portal"></span><span class="vbot-mini" aria-hidden="true">V</span>';
    const panel = el("section", {id:"vbot-panel", class:"vbot-panel", role:"dialog", "aria-label":"Assistant V-BOT", "aria-modal":"false", hidden:""});
    const head = el("header", {class:"vbot-head"});
    const title = el("strong", {text:"V-BOT"});
    const close = el("button", {type:"button", class:"vbot-close", "aria-label":"Fermer"}, "×");
    head.append(title, close);
    const avatar = el("div", {class:"vbot-avatar", "aria-hidden":"true"});
    avatar.innerHTML = '<svg viewBox="0 0 120 120" role="img"><defs><linearGradient id="vbShell" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cbd8e3"/></linearGradient><filter id="vbGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="M60 7 69 14 80 13 87 23 98 29 98 42 107 52 103 65 107 77 97 87 93 99 80 102 71 112 58 108 46 113 37 103 24 100 20 87 10 78 15 65 11 53 21 42 22 29 35 24 44 13 56 15Z" fill="url(#vbShell)" stroke="#9fb3c4" stroke-width="2"/><rect x="27" y="36" width="66" height="43" rx="19" fill="#10131b"/><ellipse cx="45" cy="56" rx="8" ry="11" fill="#20e6a0" filter="url(#vbGlow)"/><ellipse cx="75" cy="56" rx="8" ry="11" fill="#20e6a0" filter="url(#vbGlow)"/><path d="M48 89 Q60 98 72 89" fill="none" stroke="#8b5cf6" stroke-width="4" stroke-linecap="round"/><path d="M22 50 12 57 18 70M98 50 108 57 102 70" fill="none" stroke="#8b5cf6" stroke-width="5" stroke-linecap="round"/><path d="M48 104 43 115M72 104 77 115" stroke="#087f61" stroke-width="7" stroke-linecap="round"/></svg>';
    const body = el("div", {class:"vbot-body"});
    const text = el("p", {id:"vbot-message", class:"vbot-message", text:"Salut ! Je suis V-BOT. Je peux t'aider à découvrir VENDORA."});
    const actions = el("div", {class:"vbot-actions"});
    const guide = el("button", {type:"button", id:"vbot-start-guide", class:"vbot-primary"}, "Découvrir VENDORA");
    const later = el("button", {type:"button", id:"vbot-dismiss", class:"vbot-secondary"}, "Plus tard");
    actions.append(guide, later);
    body.append(text, actions);
    panel.append(head, avatar, body);
    root.append(dock, panel);
    document.body.append(root);

    /* Un toucher sur le robot ou sur × range la bulle sans rien perdre : il la retrouve en le retouchant. */
    dock.addEventListener("click", () => { if (state.open) minimize(); else setOpen(true); });
    close.addEventListener("click", minimize);
    later.addEventListener("click", () => setOpen(false));
    guide.addEventListener("click", () => {
      setOpen(false);
      if (window.VBotGuide) window.VBotGuide.start();
      else say("La visite guidée sera disponible après le chargement du module de guide.");
    });
  }
  function setOpen(value) {
    ensureUI();
    state.restored = !!value && state.kept;
    state.open = !!value;
    state.kept = false;
    document.getElementById("vbot-root")?.classList.remove("vbot-kept");
    const panel = document.getElementById("vbot-panel");
    const dock = document.getElementById("vbot-dock");
    panel.hidden = !state.open;
    dock.setAttribute("aria-expanded", String(state.open));
    dock.classList.toggle("is-open", state.open);
    if (state.open) document.getElementById("vbot-message")?.focus?.({ preventScroll: true });
  }
  /* La bulle s'efface, mais le message et ses boutons restent. */
  function minimize() {
    if (!state.open) return;
    setOpen(false);
    state.kept = true;
    document.getElementById("vbot-root")?.classList.add("vbot-kept");
  }
  function say(message, mood="happy", options={}) {
    ensureUI();
    state.mood = mood;
    const panel = document.getElementById("vbot-panel");
    const msg = document.getElementById("vbot-message");
    msg.textContent = String(message || "");
    panel.dataset.mood = mood;
    setOpen(options.open !== false);
    if (options.duration && options.duration > 0) {
      clearTimeout(state.timer);
      state.timer = setTimeout(() => setOpen(false), options.duration);
    }
  }
  function notify(type, payload={}) {
    const item = messages[type];
    if (!item) return false;
    const extra = payload && typeof payload.message === "string" ? " " + payload.message : "";
    say(item[1] + extra, item[0], {open:true});
    return true;
  }
  function highlight(selector) {
    document.querySelectorAll(".vbot-highlight").forEach(n => n.classList.remove("vbot-highlight"));
    const target = typeof selector === "string" ? document.querySelector(selector) : selector;
    if (!target) return false;
    target.classList.add("vbot-highlight");
    target.scrollIntoView?.({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"center", inline:"nearest"});
    return true;
  }
  function clearHighlight() {
    document.querySelectorAll(".vbot-highlight").forEach(n => n.classList.remove("vbot-highlight"));
  }
  function mood(value) {
    const panel = document.getElementById("vbot-panel");
    if (panel) panel.dataset.mood = value;
    state.mood = value;
  }
  function hide() { setOpen(false); clearHighlight(); }
  function celebrate(message="Bravo ! Mission accomplie !") {
    document.getElementById("vbot-root")?.classList.add("vbot-celebrate");
    say(message, "proud", {open:true});
    setTimeout(() => document.getElementById("vbot-root")?.classList.remove("vbot-celebrate"), 1800);
  }
  function moveTo(selector) { return highlight(selector); }

  window.VBot = {say, notify, mood, hide, celebrate, moveTo, highlight, clearHighlight, open:()=>setOpen(true), close:()=>setOpen(false), isOpen:()=>state.open, minimize, isKept:()=>state.kept, wasRestored:()=>state.restored};
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureUI, {once:true});
  else ensureUI();
})();