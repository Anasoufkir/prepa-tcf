// Comptes et offres (version auto-hébergée) : barre de compte, droits par offre, invitations à passer à l'offre supérieure.
(() => {
  const uid = (document.cookie.match(/(?:^|;\s*)tcf_uid=([^;]+)/) || [])[1] || "";
  // Un autre compte s'est connecté sur ce navigateur : on repart d'un historique local vide.
  try {
    if (localStorage.getItem("tcf.owner") !== uid) {
      Object.keys(localStorage).filter((k) => k.startsWith("tcf.") && k !== "tcf.goal" && k !== "tcf.theme").forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("tcf.owner", uid);
    }
  } catch {}

  let ME = null;
  const ready = fetch("/api/me", { credentials: "same-origin" }).then((r) => {
    if (r.status === 401) { location.href = "/login.html"; throw 0; }
    return r.json();
  }).then((m) => { ME = m; bar(); locks(); return m; }).catch(() => null);

  const css = document.createElement("style");
  css.textContent = `.acct{display:flex;gap:8px;align-items:center;font-size:14px}.acct a{white-space:nowrap}.acct .pl{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-weight:600;text-decoration:none;color:var(--ink)}
.lock{display:inline-block;margin-left:6px;font-size:12px;font-weight:700;background:var(--red);color:#fff;border-radius:999px;padding:2px 8px;vertical-align:middle}
.upsell{position:fixed;inset:0;background:rgb(0 0 0/.55);display:grid;place-items:center;z-index:100;padding:16px}
.upsell>div{background:var(--bg);color:var(--ink);border-radius:16px;max-width:460px;padding:24px;box-shadow:0 20px 60px rgb(0 0 0/.3)}`;
  document.head.appendChild(css);

  function bar() {
    const head = document.querySelector("header .wrap");
    if (!head || !ME || document.querySelector(".acct")) return;
    const d = document.createElement("div");
    d.className = "acct";
    d.innerHTML = `<a class="pl" href="/compte.html" title="Mon compte">${esc(ME.planName)}</a>${ME.role === "admin" ? '<a href="/compte.html#admin">Admin</a>' : ""}<a href="#" id="logout">Déconnexion</a>`;
    head.appendChild(d);
    d.querySelector("#logout").onclick = async (e) => {
      e.preventDefault();
      await fetch("/api/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      location.href = "/login.html";
    };
  }
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const allowed = (k) => !ME || ME.rights.examens === "*" || (ME.rights.examens || []).includes(k);

  // Signale les examens réservés aux offres payantes.
  function locks() {
    document.querySelectorAll("[data-start]").forEach((b) => {
      if (!allowed(b.dataset.start) && !b.querySelector(".lock")) b.insertAdjacentHTML("beforeend", '<span class="lock">Standard</span>');
    });
  }
  new MutationObserver(() => ME && locks()).observe(document.documentElement, { childList: true, subtree: true });

  const MSG = {
    examen: ["Examen réservé aux abonnés", "Cet examen blanc fait partie des offres Standard et Premium. L'offre Découverte donne accès au mini-test, à l'examen civique et aux épreuves de compréhension IRN."],
    examens: ["Quota du mois atteint", "Vous avez utilisé vos examens blancs gratuits de ce mois. Passez à l'offre Standard pour des examens illimités."],
    pdf: ["Rapport PDF réservé aux abonnés", "Le rapport PDF détaillé (scores, erreurs, modèles, conseils) est inclus dans les offres Standard et Premium."],
  };
  function upsell(kind) {
    const [t, p] = MSG[kind] || MSG.examen;
    const w = document.createElement("div");
    w.className = "upsell";
    w.innerHTML = `<div role="dialog" aria-modal="true"><h3>${t}</h3><p>${p}</p><div class="row" style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="/compte.html#offres">Voir les offres</a><button class="btn ghost">Plus tard</button></div></div>`;
    w.onclick = (e) => { if (e.target === w || e.target.closest("button")) w.remove(); };
    document.body.appendChild(w);
  }

  window.TCFGate = {
    ready,
    can: (f) => !ME || (f === "pdf" ? ME.rights.pdf : true),
    upsell,
    async start(k) {
      await ready;
      const r = await fetch("/api/exam/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) });
      if (r.status === 401) { location.href = "/login.html"; return false; }
      if (r.status === 403) { const j = await r.json().catch(() => ({})); upsell(j.need === "examens" ? "examens" : "examen"); return false; }
      return r.ok;
    },
  };
})();
