/* V-BOT, petit marchand roulant : personnage original de VENDORA, et ses mouvements.
   S'ajoute à vbot.js (panneau et messages inchangés). */
(() => {
  "use strict";
  const robot = `<svg class="rb" viewBox="0 0 120 140" aria-hidden="true">
<ellipse class="rb-shadow" cx="60" cy="133" rx="30" ry="5"/>
<g class="rb-all">
  <g class="rb-leg rb-legL"><path d="M50 101v22" stroke="#066049" stroke-width="8" stroke-linecap="round"/><path d="M37 130q1-8 13-8q8 0 8 8z" fill="#ffb020"/></g>
  <g class="rb-leg rb-legR"><path d="M70 101v22" stroke="#066049" stroke-width="8" stroke-linecap="round"/><path d="M62 130q0-8 8-8q12 0 13 8z" fill="#ffb020"/></g>
  <g class="rb-arm rb-armL"><path d="M33 76Q19 80 17 93" fill="none" stroke="#066049" stroke-width="7" stroke-linecap="round"/><circle cx="17" cy="95" r="7" fill="#ffb020"/></g>
  <g class="rb-arm rb-armR"><path d="M87 76Q101 80 103 93" fill="none" stroke="#066049" stroke-width="7" stroke-linecap="round"/><circle cx="103" cy="95" r="7" fill="#ffb020"/></g>
  <rect x="32" y="67" width="56" height="37" rx="11" fill="#0c8f6b"/>
  <path d="M48 67v37" stroke="#066049" stroke-width="3"/><path d="M60 78l6 14 7-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="rb-head">
    <rect x="27" y="23" width="66" height="44" rx="16" fill="#0c8f6b"/>
    <rect x="34" y="31" width="52" height="30" rx="11" fill="#10151f"/>
    <g class="rb-eyes"><circle cx="49" cy="44" r="6" fill="#7dffd0"/><circle cx="71" cy="44" r="6" fill="#7dffd0"/></g>
    <g class="rb-shut" fill="none" stroke="#7dffd0" stroke-width="3" stroke-linecap="round"><path d="M43 45q6 4 12 0M65 45q6 4 12 0"/></g>
    <path class="rb-mouth" d="M53 54q7 5 14 0" fill="none" stroke="#7dffd0" stroke-width="3" stroke-linecap="round"/>
    <g class="rb-roof"><path d="M25 26L33 9h54l8 17z" fill="#fff"/><path d="M33 9h11l-4 17H25zM55 9h11l1 17H53zM76 9h11l8 17H80z" fill="#ff6b3d"/><path d="M25 26q7 9 14 0q7 9 14 0q7 9 14 0q7 9 14 0q7 9 14 0z" fill="#ff6b3d"/></g>
  </g>
</g>
<g class="rb-z" fill="#8b5cf6" font-weight="800" font-family="sans-serif"><text x="92" y="30" font-size="16">z</text><text x="103" y="17" font-size="12">z</text></g>
<g class="rb-stars" fill="#ffb020"><path d="M12 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M105 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M98 6l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
</svg>`;
  /* Sa maison, toujours visible dans son coin. */
  const house = `<svg viewBox="0 0 80 84" aria-hidden="true">
<ellipse cx="40" cy="80" rx="36" ry="4" fill="rgba(0,0,0,.18)"/>
<path d="M10 34h60v42q0 4-4 4H14q-4 0-4-4z" fill="#c9873f"/><path d="M10 48h60M10 63h60" stroke="#a86b2b" stroke-width="2"/>
<path d="M25 80V58q0-15 15-15t15 15v22z" fill="#241a12"/>
<g class="nc-in"><circle cx="34" cy="64" r="4" fill="#7dffd0"/><circle cx="46" cy="64" r="4" fill="#7dffd0"/></g>
<g class="nc-shut" fill="none" stroke="#7dffd0" stroke-width="2.5" stroke-linecap="round"><path d="M30 64q4 3 8 0M42 64q4 3 8 0"/></g>
<path d="M2 38L40 6l38 32q1 4-4 4H6q-5 0-4-4z" fill="#ff6b3d"/><path d="M28 16L20 42h10l5-31zM52 16l8 26H50l-5-31z" fill="#fff"/>
<circle cx="40" cy="30" r="8" fill="#066049"/><path d="M36 27l4 7 4-7" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<g class="nc-z" fill="#8b5cf6" font-weight="800" font-family="sans-serif"><text x="62" y="20" font-size="13">z</text><text x="72" y="9" font-size="10">z</text></g>
</svg>`;
  let niche, inTimer = 0;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const POSES = ["walk", "wave", "jump", "spin", "dance", "sleep", "party", "worry", "look", "held"];
  const CONTROLS = "button,a[href],input,select,textarea,[role=button],[data-bz]";
  const REST = 10000; // sans action pendant ce temps, il est « fatigué » et rentre dans sa niche
  let pinned = false, dock, pose = "", poseTimer = 0, restTimer = 0, liveTimer = 0, followTimer = 0, x = 0, y = 0, dragging = false, lastFollow = 0;

  function act(name, ms) {
    if (!dock) return;
    clearTimeout(poseTimer);
    POSES.forEach(p => dock.classList.remove("is-" + p));
    pose = name || "";
    if (!name || (still() && name !== "sleep")) return;
    void dock.offsetWidth;
    dock.classList.add("is-" + name);
    if (ms) poseTimer = setTimeout(() => act(""), ms);
  }

  /* x, y = écart par rapport à sa place (la boîte, en bas à droite). */
  function place(nx, ny, ms) {
    dock.style.transition = ms ? "transform " + ms + "ms linear" : "none";
    dock.style.transform = "translate(" + nx + "px," + ny + "px)";
    x = nx; y = ny;
    bubble();
  }
  /* La bulle de BD : posée au-dessus de lui (ou dessous s'il est tout en haut), la pointe vers sa tête. */
  function bubble() {
    const panel = document.getElementById("vbot-panel");
    if (!dock || !panel || panel.hidden) return;
    const home = homeRect(), w = panel.offsetWidth, h = panel.offsetHeight;
    const left = home.left + x, top = home.top + y, mid = left + home.width / 2;
    const px = Math.max(8, Math.min(innerWidth - w - 8, mid - w / 2));
    const below = top - h - 14 < 8 && top + home.height + h + 14 < innerHeight;
    const py = below ? top + home.height + 14 : Math.max(8, top - h - 14);
    panel.classList.toggle("is-below", below);
    panel.style.left = px + "px"; panel.style.top = py + "px";
    panel.style.setProperty("--tail", Math.max(22, Math.min(w - 22, mid - px)) + "px");
  }
  /* Quand il parle, il sort et revient à sa place, sauf si on l'a posé ailleurs avec le doigt. */
  function speak() {
    if (!dock || dragging) return;
    clearTimeout(followTimer); leaveBox();
    dock.classList.remove("is-away");
    if (!pinned) place(0, 0, 0);
    act("wave", 1400);
    bubble();
    requestAnimationFrame(bubble);
  }
  function homeRect() {
    const t = dock.style.transform, tr = dock.style.transition;
    dock.style.transition = "none"; dock.style.transform = "none";
    const r = dock.getBoundingClientRect();
    dock.style.transform = t; void dock.offsetWidth; dock.style.transition = tr;
    return r;
  }
  const visible = e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && getComputedStyle(e).visibility !== "hidden" ? r : null; };
  function obstacles() {
    return [...document.querySelectorAll(CONTROLS + ",.vbot-highlight,.toast.show")]
      .filter(e => e !== dock && !e.closest("#vbot-root"))
      .map(e => ({ e, r: visible(e) }))
      /* Les grandes cartes peuvent être frôlées ; les petits boutons jamais couverts. */
      .filter(o => o.r && o.r.width * o.r.height < 40000)
      .map(o => o.r);
  }
  /* Une place libre à côté de l'endroit où se passe l'action, sans rien cacher. */
  function freeSpot(near) {
    const w = dock.offsetWidth || 60, h = dock.offsetHeight || 70, blocks = obstacles();
    const clamp = (v, max) => Math.max(4, Math.min(max, v));
    const fits = p => !blocks.some(r => p.left < r.right + 2 && p.left + w > r.left - 2 && p.top < r.bottom + 2 && p.top + h > r.top - 2);
    const tries = [];
    if (near) {
      const cy = near.top + near.height / 2 - h / 2, cx = near.left + near.width / 2 - w / 2;
      tries.push([near.right + 6, cy], [near.left - w - 6, cy], [cx, near.top - h - 6], [cx, near.bottom + 6]);
    }
    const all = [];
    for (let top = 70; top <= innerHeight - h - 4; top += 24) for (let left = 4; left <= innerWidth - w - 4; left += 24) all.push([left, top]);
    const aim = near ? { x: near.left + near.width / 2, y: near.top + near.height / 2 } : { x: innerWidth, y: innerHeight };
    all.sort((a, b) => Math.hypot(a[0] - aim.x, a[1] - aim.y) - Math.hypot(b[0] - aim.x, b[1] - aim.y));
    for (const [l, t] of tries.concat(all)) {
      const p = { left: clamp(l, innerWidth - w - 4), top: clamp(t, innerHeight - h - 4) };
      if (fits(p)) return p;
    }
    return null;
  }
  function walkTo(spot) {
    if (!dock) return;
    const home = homeRect(), nx = spot.left - home.left, ny = spot.top - home.top;
    const distance = Math.hypot(nx - x, ny - y);
    if (distance < 8) return;
    if (still()) return place(nx, ny, 0);
    const ms = Math.round(Math.min(1800, Math.max(450, distance * 4)));
    dock.classList.toggle("to-left", nx < x);
    act("walk", ms);
    place(nx, ny, ms);
  }
  function leaveBox() {
    clearTimeout(liveTimer); clearTimeout(inTimer);
    dock.classList.remove("is-boxed"); niche?.classList.remove("is-home", "is-peek");
    if (pose === "sleep") act("");
  }
  function goBox() {
    if (!dock || window.VBot?.isOpen() || window.VBotGuide?.isActive() || dragging) return rest();
    const home = homeRect();
    if (!home.width) return rest();
    dock.classList.remove("is-away");
    walkTo({ left: home.left, top: home.top });
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      /* Il entre par la porte, regarde une dernière fois, puis s'endort. */
      act("");
      dock.classList.add("is-boxed");
      niche.classList.add("is-peek");
      inTimer = setTimeout(() => { niche.classList.remove("is-peek"); niche.classList.add("is-home"); }, still() ? 0 : 1400);
    }, still() ? 0 : 1900);
  }
  function rest() { clearTimeout(restTimer); restTimer = setTimeout(goBox, REST); }

  /* Se rend là où l'action se fait. */
  /* passive : simple vérification de place (défilement, clavier…), qui ne le réveille pas. */
  function follow(element, delay, passive) {
    clearTimeout(followTimer);
    followTimer = setTimeout(() => {
      if (!dock || dragging || window.VBot?.isOpen()) return;
      const typing = document.activeElement && document.activeElement.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea");
      dock.classList.toggle("is-away", !!typing);
      if (typing || (passive && dock.classList.contains("is-boxed"))) return;
      const layer = document.querySelector(".modal.show .modal-content, #bzSheet:not([hidden]) .bz-sheet-inner, #bzFSheet:not([hidden]) .bz-fsheet-inner");
      let target = element && element.isConnected && visible(element);
      if (!target && layer) target = visible(layer);
      const spot = freeSpot(target || null);
      dock.classList.toggle("is-away", !spot);
      if (!spot) return;
      clearTimeout(liveTimer);
      leaveBox();
      walkTo(spot);
      if (!passive) rest();
    }, delay == null ? 350 : delay);
  }

  /* Petits gestes quand il attend. */
  function live() {
    setInterval(() => {
      if (document.hidden || dragging || pose || window.VBot?.isOpen() || dock.classList.contains("is-boxed")) return;
      const n = Math.random();
      if (n < .25) act("wave", 1800); else if (n < .45) act("look", 2200); else if (n < .52) act("spin", 900); else if (n < .6) act("dance", 2600);
    }, 6000);
  }
  function wrap(name, extra) {
    const original = window.VBot[name];
    window.VBot[name] = (...args) => { const out = original(...args); extra(...args); return out; };
  }
  function mount() {
    dock = document.getElementById("vbot-dock");
    const avatar = document.querySelector("#vbot-panel .vbot-avatar");
    if (!dock || !avatar || dock.classList.contains("vbot-perso")) return;
    dock.classList.add("vbot-perso");
    dock.innerHTML = robot;
    avatar.innerHTML = robot;
    const inPanel = avatar.querySelector(".rb");
    const mood = m => { inPanel.dataset.mood = m || "happy"; };
    /* Chaque nouveau message (quelle que soit son origine) donne une attitude au robot. */
    const panel = document.getElementById("vbot-panel");
    new MutationObserver(() => {
      const m = panel.dataset.mood || "happy";
      inPanel.dataset.mood = m;
      if (m === "worried" || m === "annoyed" || m === "serious") act("worry", 2500);
      else if (m === "proud") act("party", 3500);
      if (!dragging) { leaveBox(); rest(); }
      else act("wave", 1800);
      bubble();
    }).observe(document.getElementById("vbot-message"), { childList: true });
    wrap("highlight", target => { const el = typeof target === "string" ? document.querySelector(target) : target; follow(el, 500); });
    wrap("close", () => { act("wave", 1200); rest(); });
    wrap("minimize", () => rest());
    let shown = false;
    new MutationObserver(() => { const open = !panel.hidden; if (open && !shown) speak(); shown = open; }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    new MutationObserver(bubble).observe(panel.querySelector(".vbot-body"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
    if (!panel.hidden) { shown = true; speak(); }

    /* On peut le prendre avec le doigt : il gigote, et reste où on le pose. */
    let sx = 0, sy = 0, fx = 0, fy = 0, moved = false;
    dock.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; fx = x; fy = y; moved = false; dragging = true; dock.setPointerCapture?.(e.pointerId); clearTimeout(liveTimer); leaveBox(); });
    dock.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) { moved = true; act("held"); }
      const h = homeRect();
      place(Math.max(4 - h.left, Math.min(innerWidth - h.right - 4, fx + dx)), Math.max(4 - h.top, Math.min(innerHeight - h.bottom - 4, fy + dy)), 0);
    });
    const up = () => { if (!dragging) return; dragging = false; if (moved) { pinned = true; act("jump", 900); bubble(); } else act("wave", 1400); rest(); };
    dock.addEventListener("pointerup", up); dock.addEventListener("pointercancel", up);
    dock.addEventListener("click", e => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);

    document.addEventListener("click", e => {
      const el = e.target.closest && e.target.closest(CONTROLS);
      if (!el || el.closest("#vbot-root") || Date.now() - lastFollow < 700) return;
      lastFollow = Date.now();
      follow(el);
    }, true);
    document.addEventListener("focusin", e => {
      /* Pendant la saisie il s'écarte tout de suite. */
      if (e.target.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea") && !e.target.closest("#vbot-root") && !window.VBot?.isOpen()) dock.classList.add("is-away");
      follow(null, 50, true);
    });
    document.addEventListener("focusout", () => follow(null, 250, true));
    /* Quand la page bouge ou change de taille, il vérifie qu'il ne cache rien. */
    const recheck = () => { if (!dock.classList.contains("is-boxed") && (x || y)) follow(null, 450, true); };
    addEventListener("scroll", recheck, { passive: true, capture: true });
    addEventListener("resize", () => { pinned = false; place(0, 0, 0); follow(null, 300, true); });
    addEventListener("hashchange", () => follow(null, 500, true));
    niche = document.createElement("button");
    niche.type = "button"; niche.id = "vbot-niche"; niche.setAttribute("aria-label", "La niche de V-BOT : l'appeler");
    niche.innerHTML = house;
    document.getElementById("vbot-root").insertBefore(niche, dock);
    /* On a besoin de lui : on touche sa niche, il sort. */
    niche.addEventListener("click", () => { leaveBox(); window.VBot.open(); act("jump", 900); rest(); });
    act("wave", 2200);
    rest();
    live();
  }
  window.VBotPerso = { act, follow, goBox, mount };
  if (document.readyState === "complete") mount();
  else addEventListener("load", mount, { once: true });
})();
