// Remplace, hors de claude.ai, les capacités de la page par des équivalents locaux :
// sample -> serveur /api/sample (API Claude, optionnelle), dictation -> reconnaissance vocale du navigateur,
// downloads -> téléchargement classique, db/user -> historique par compte sur le serveur,
// tts -> voix du navigateur (gérée par app.js).
(() => {
  if (window.claude) return;
  const health = fetch("/api/health").then((r) => r.json()).catch(() => ({ ai: false }));
  const parseJSON = (t) => {
    const s = String(t).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    try { return JSON.parse(s); } catch {}
    const m = s.match(/[\[{][\s\S]*[\]}]/);
    if (m) return JSON.parse(m[0]);
    throw { message: "Réponse illisible" };
  };
  async function call(prompt) {
    const text = typeof prompt === "string" ? prompt : prompt.map((m) => m.content).join("\n\n");
    const r = await fetch("/api/sample", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: text }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: r.status === 429 ? "rate_limited" : "error", message: j.error || "Erreur " + r.status };
    return j.text;
  }
  const sample = async (p) => ({ text: await call(p), truncated: false });
  sample.json = async (p) => parseJSON(await call(p));

  function dictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const L = { p: new Set(), f: new Set(), s: new Set() };
    const on = (set) => (fn) => { set.add(fn); return () => set.delete(fn); };
    let rec = null;
    return {
      onPartial: on(L.p), onFinal: on(L.f), onState: on(L.s),
      start() {
        rec = new SR(); rec.lang = "fr-FR"; rec.continuous = true; rec.interimResults = true;
        rec.onresult = (e) => {
          let interim = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) L.f.forEach((f) => f({ text: t.trim() })); else interim += t;
          }
          if (interim) L.p.forEach((f) => f({ text: interim }));
        };
        rec.onend = () => L.s.forEach((f) => f({ state: "idle", reason: "stopped" }));
        rec.onerror = (e) => L.s.forEach((f) => f({ state: "idle", reason: e.error }));
        rec.start(); L.s.forEach((f) => f({ state: "listening" }));
        return Promise.resolve();
      },
      stop() { try { rec && rec.stop(); } catch {} return Promise.resolve(); },
    };
  }
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },
  };
  // Historique des résultats, enregistré sur le serveur pour chaque compte.
  const historyDB = {
    collection: () => ({
      get: async () => {
        const r = await fetch("/api/history");
        const list = r.ok ? await r.json() : [];
        return { docs: list.map((v) => ({ data: () => v })) };
      },
    }),
    doc: (p) => ({
      set: (rec) => fetch("/api/history/" + encodeURIComponent(p.split("/").pop()), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rec) }),
    }),
  };
  window.claude = {
    use: async (name) => {
      if (name === "sample") return (await health).ai ? sample : null;
      if (name === "dictation") return dictation();
      if (name === "downloads") return downloads;
      if (name === "user") { const id = (document.cookie.match(/(?:^|;\s*)tcf_uid=([^;]+)/) || [])[1]; return id ? { id: async () => id } : null; }
      if (name === "db") return historyDB;
      return null; // tts : la page utilise la voix du navigateur
    },
  };
})();
