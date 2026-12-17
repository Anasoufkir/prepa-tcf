// Prépa TCF – serveur autonome (Docker).
// Sert la plateforme derrière un compte (e-mail + mot de passe), gère les offres
// (Gratuit, Standard, Premium) et relaie les demandes de correction vers l'API Claude.
// La clé ANTHROPIC_API_KEY reste côté serveur : elle n'est jamais envoyée au navigateur.
import http from "node:http";
import https from "node:https";
import crypto from "node:crypto";
import { readFile, writeFile, rename, mkdir, stat, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "public");
const DATA = process.env.DATA_DIR || "/data";
const PORT = Number(process.env.PORT || 8080);
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = process.env.CLAUDE_EFFORT || "medium";
const TLS_CERT = process.env.TLS_CERT, TLS_KEY = process.env.TLS_KEY;
const TLS = Boolean(TLS_CERT && TLS_KEY && existsSync(TLS_CERT) && existsSync(TLS_KEY));
const SECURE = TLS || process.env.COOKIE_SECURE === "1";
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const client = HAS_KEY ? new Anthropic() : null;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".pdf": "application/pdf", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
// Pages visibles sans compte : la page de connexion et de tarifs.
const PUBLIC = new Set(["/login.html", "/thumb.png", "/favicon.ico"]);
const DAY = 86_400_000;

// ---------- Stockage (fichiers JSON dans le volume /data) ----------
let db = { users: {}, sessions: {}, requests: [] };
let plans = null;
let saving = Promise.resolve();

async function writeJSON(file, value) {
  const tmp = file + ".tmp";
  await writeFile(tmp, JSON.stringify(value, null, 1));
  await rename(tmp, file);
}
function save() { saving = saving.then(() => writeJSON(path.join(DATA, "db.json"), db)).catch((e) => console.error("Sauvegarde impossible :", e.message)); return saving; }

async function loadPlans() {
  const file = path.join(DATA, "plans.json");
  if (!existsSync(file)) await copyFile(path.join(HERE, "plans.json"), file);
  plans = JSON.parse(await readFile(file, "utf8"));
}
const offer = (id) => plans.offres.find((o) => o.id === id) || plans.offres[0];

async function init() {
  await mkdir(path.join(DATA, "history"), { recursive: true });
  if (existsSync(path.join(DATA, "db.json"))) db = JSON.parse(await readFile(path.join(DATA, "db.json"), "utf8"));
  await loadPlans();
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const email = ADMIN_EMAIL.trim().toLowerCase();
    let u = Object.values(db.users).find((x) => x.email === email);
    if (!u) { u = await newUser("Administrateur", email, ADMIN_PASSWORD); console.log("Compte administrateur créé :", email); }
    else if (!(await checkPw(ADMIN_PASSWORD, u.pw))) { u.pw = await hashPw(ADMIN_PASSWORD); console.log("Mot de passe administrateur mis à jour depuis .env"); }
    u.role = "admin"; u.plan = plans.offres[plans.offres.length - 1].id; u.until = null;
    await save();
  }
  const now = Date.now();
  for (const [t, s] of Object.entries(db.sessions)) if (s.exp < now) delete db.sessions[t];
  db.blocked ||= {};
  // UNBLOCK_IPS=1.2.3.4,5.6.7.8 (ou "all") dans .env débloque des adresses au démarrage.
  const unblock = (process.env.UNBLOCK_IPS || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (unblock.includes("all")) db.blocked = {}; else unblock.forEach((ip) => delete db.blocked[ip]);
  await save();
}

// ---------- Mots de passe et sessions ----------
const scrypt = (pw, salt) => new Promise((ok, ko) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? ko(e) : ok(k))));
async function hashPw(pw) { const salt = crypto.randomBytes(16); return salt.toString("hex") + ":" + (await scrypt(pw, salt)).toString("hex"); }
async function checkPw(pw, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const k = await scrypt(pw, Buffer.from(salt, "hex"));
  return crypto.timingSafeEqual(k, Buffer.from(hash, "hex"));
}
async function newUser(name, email, password) {
  const id = "u" + crypto.randomBytes(8).toString("hex");
  db.users[id] = { id, name, email, pw: await hashPw(password), role: "user", plan: plans.offres[0].id, until: null, created: Date.now(), usage: {} };
  return db.users[id];
}
function cookies(req) { return Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=").map(decodeURIComponent)).filter((c) => c[0])); }
function currentUser(req) {
  const t = cookies(req).sid, s = t && db.sessions[t];
  if (!s || s.exp < Date.now()) return null;
  return db.users[s.uid] || null;
}
function openSession(res, u) {
  const t = crypto.randomBytes(32).toString("hex");
  db.sessions[t] = { uid: u.id, exp: Date.now() + 30 * DAY };
  const base = `Path=/; SameSite=Lax; Max-Age=${30 * 86400}${SECURE ? "; Secure" : ""}`;
  res.setHeader("Set-Cookie", [`sid=${t}; HttpOnly; ${base}`, `tcf_uid=${u.id}; ${base}`]);
}

// ---------- Offres, droits et quotas ----------
const month = () => new Date().toISOString().slice(0, 7);
function activePlan(u) {
  if (u.until && u.until < Date.now()) { u.plan = plans.offres[0].id; u.until = null; save(); }
  return offer(u.plan);
}
function usage(u) { const m = month(); if (!u.usage || u.usage.m !== m) u.usage = { m, exams: 0, ai: 0 }; return u.usage; }
function rights(u) {
  const p = activePlan(u), us = usage(u);
  const aiLeft = p.ia_par_mois == null ? null : Math.max(0, p.ia_par_mois - us.ai);
  const examsLeft = p.examens_par_mois == null ? null : Math.max(0, p.examens_par_mois - us.exams);
  return { plan: p.id, examens: p.examens, pdf: !!p.pdf, ai: HAS_KEY && (aiLeft === null || aiLeft > 0) && p.ia_par_mois !== 0, aiLeft, examsLeft };
}
function publicUser(u) {
  const p = activePlan(u);
  return { id: u.id, name: u.name, email: u.email, role: u.role, plan: p.id, planName: p.nom, until: u.until, usage: usage(u), rights: rights(u) };
}

// ---------- Utilitaires HTTP ----------
function send(res, code, body, type = "application/json; charset=utf-8") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
async function readBody(req, max = 300_000) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > max) throw Object.assign(new Error("Requête trop volumineuse"), { status: 413 }); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { throw Object.assign(new Error("JSON invalide"), { status: 400 }); }
}
const buckets = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(), list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now); buckets.set(key, list);
  return list.length > max;
}
// N'utilise X-Forwarded-For que derrière un proxy de confiance (sinon un attaquant pourrait changer d'adresse à volonté).
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const ipOf = (req) => ((TRUST_PROXY && (req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "?").replace(/^::ffff:/, "");

// ---------- Blocage des adresses après des échecs de connexion ----------
const MAX_FAILS = Math.max(1, Number(process.env.LOGIN_MAX_ATTEMPTS || 3));
const BLOCK_MIN = Math.max(0, Number(process.env.LOGIN_BLOCK_MINUTES || 60)); // 0 = jusqu'au déblocage par l'admin
const ALLOW = new Set((process.env.ALLOWED_IPS || "").split(",").map((x) => x.trim()).filter(Boolean));
function blockedUntil(ip) {
  if (ALLOW.has(ip)) return 0;
  const b = db.blocked?.[ip];
  if (!b || !b.until) return 0;
  if (b.until !== -1 && b.until < Date.now()) { delete db.blocked[ip]; save(); return 0; }
  return b.until;
}
function loginFailed(ip, email) {
  if (ALLOW.has(ip)) return false;
  db.blocked ||= {};
  const b = (db.blocked[ip] ||= { fails: 0, until: 0, emails: [] });
  if (b.last && Date.now() - b.last > 15 * 60_000 && !b.until) b.fails = 0; // les échecs anciens sont oubliés après 15 min
  b.fails++; b.last = Date.now();
  if (email && !b.emails.includes(email)) b.emails = [...b.emails, email].slice(-5);
  if (b.fails >= MAX_FAILS) { b.until = BLOCK_MIN ? Date.now() + BLOCK_MIN * 60_000 : -1; console.warn(`Adresse bloquée après ${b.fails} échecs de connexion : ${ip}`); }
  save();
  return b.until !== 0;
}
const blockedMsg = (until) => until === -1 ? "Trop de tentatives échouées : cette adresse est bloquée. Contactez l'administrateur." : `Trop de tentatives échouées : cette adresse est bloquée jusqu'à ${new Date(until).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.`;
const emailOk = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;

// ---------- Claude ----------
const SYSTEM = "Tu es l'assistant pédagogique d'une plateforme de préparation au TCF (Test de connaissance du français). Tu corriges, évalues et rédiges des exercices en français. Quand on te demande du JSON, réponds uniquement avec du JSON valide, sans texte autour ni bloc de code.";
async function askClaude(prompt) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: { effort: EFFORT },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw Object.assign(new Error("La demande a été refusée par le modèle."), { status: 422 });
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

// ---------- Historique des résultats (un fichier par compte) ----------
const histFile = (uid) => path.join(DATA, "history", uid.replace(/[^\w]/g, "") + ".json");
async function readHist(uid) { try { return JSON.parse(await readFile(histFile(uid), "utf8")); } catch { return []; } }

// ---------- API ----------
async function api(req, res, url) {
  const route = req.method + " " + url.pathname;
  const mutating = req.method !== "GET";
  if (mutating && !(req.headers["content-type"] || "").includes("application/json")) return send(res, 415, { error: "JSON attendu" });

  if (route === "GET /api/plans") return send(res, 200, { devise: plans.devise, promo: plans.promo, offres: plans.offres, paiement: plans.paiement });

  if (route === "POST /api/signup") {
    if (blockedUntil(ipOf(req))) return send(res, 403, { error: blockedMsg(blockedUntil(ipOf(req))) });
    if (limited("signup:" + ipOf(req), 5, 3600_000)) return send(res, 429, { error: "Trop d'inscriptions depuis cette adresse, réessayez plus tard." });
    const { name, email, password } = await readBody(req);
    const e = String(email || "").trim().toLowerCase();
    if (!emailOk(e)) return send(res, 400, { error: "Adresse e-mail invalide." });
    if (typeof password !== "string" || password.length < 8) return send(res, 400, { error: "Le mot de passe doit faire au moins 8 caractères." });
    if (Object.values(db.users).some((u) => u.email === e)) return send(res, 409, { error: "Un compte existe déjà avec cette adresse." });
    const u = await newUser(String(name || "").trim().slice(0, 80) || e.split("@")[0], e, password);
    openSession(res, u); await save();
    return send(res, 201, publicUser(u));
  }

  if (route === "POST /api/login") {
    const { email, password } = await readBody(req);
    const e = String(email || "").trim().toLowerCase();
    const ip = ipOf(req), until = blockedUntil(ip);
    if (until) return send(res, 403, { error: blockedMsg(until) });
    if (limited("login:" + e, 8, 900_000)) return send(res, 429, { error: "Trop d'essais pour ce compte. Patientez 15 minutes." });
    const u = Object.values(db.users).find((x) => x.email === e);
    if (!u || typeof password !== "string" || !(await checkPw(password, u.pw))) {
      if (loginFailed(ip, e)) return send(res, 403, { error: blockedMsg(db.blocked[ip].until) });
      const left = MAX_FAILS - db.blocked[ip].fails;
      return send(res, 401, { error: `E-mail ou mot de passe incorrect. Encore ${left} essai${left > 1 ? "s" : ""} avant le blocage de votre adresse.` });
    }
    if (db.blocked?.[ip]) { delete db.blocked[ip]; }
    openSession(res, u); await save();
    return send(res, 200, publicUser(u));
  }

  if (route === "POST /api/logout") {
    delete db.sessions[cookies(req).sid]; await save();
    res.setHeader("Set-Cookie", ["sid=; Path=/; Max-Age=0", "tcf_uid=; Path=/; Max-Age=0"]);
    return send(res, 200, { ok: true });
  }

  // Tout ce qui suit exige d'être connecté.
  const u = currentUser(req);
  if (!u) return send(res, 401, { error: "Connexion requise." });

  if (route === "GET /api/me") return send(res, 200, publicUser(u));
  if (route === "GET /api/health") return send(res, 200, { ai: rights(u).ai, model: HAS_KEY ? MODEL : null, keyConfigured: HAS_KEY });

  if (route === "POST /api/password") {
    const { old, password } = await readBody(req);
    if (!(await checkPw(String(old || ""), u.pw))) return send(res, 401, { error: "Mot de passe actuel incorrect." });
    if (typeof password !== "string" || password.length < 8) return send(res, 400, { error: "Le nouveau mot de passe doit faire au moins 8 caractères." });
    u.pw = await hashPw(password);
    for (const [t, s] of Object.entries(db.sessions)) if (s.uid === u.id && t !== cookies(req).sid) delete db.sessions[t];
    await save();
    return send(res, 200, { ok: true });
  }

  if (route === "POST /api/exam/start") {
    const { k } = await readBody(req);
    const r = rights(u);
    if (r.examens !== "*" && !(r.examens || []).includes(k)) return send(res, 403, { error: "plan", need: "examen" });
    if (r.examsLeft === 0) return send(res, 403, { error: "quota", need: "examens" });
    usage(u).exams++; await save();
    return send(res, 200, { ok: true, examsLeft: rights(u).examsLeft });
  }

  if (route === "POST /api/sample") {
    const r = rights(u);
    if (!HAS_KEY) return send(res, 503, { error: "La correction IA n'est pas configurée sur ce serveur." });
    if (!r.ai) return send(res, 403, { error: "Votre offre ne comprend pas (ou plus ce mois-ci) la correction par IA." });
    if (limited("ai:" + u.id, 20, 60_000)) return send(res, 429, { error: "Trop de demandes, réessayez dans une minute." });
    const { prompt } = await readBody(req);
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 60_000) return send(res, 400, { error: "Demande invalide." });
    try {
      const text = await askClaude(prompt);
      usage(u).ai++; await save();
      return send(res, 200, { text });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: "Limite de l'API atteinte, réessayez plus tard." });
      if (e instanceof Anthropic.AuthenticationError) return send(res, 502, { error: "Clé API du serveur invalide." });
      if (e instanceof Anthropic.APIConnectionError) return send(res, 502, { error: "Impossible de joindre l'API Claude." });
      if (e instanceof Anthropic.APIError) return send(res, 502, { error: `Erreur de l'API Claude (${e.status ?? "?"}).` });
      return send(res, e.status || 500, { error: e.message || "Erreur" });
    }
  }

  if (route === "GET /api/history") return send(res, 200, await readHist(u.id));
  if (req.method === "PUT" && url.pathname.startsWith("/api/history/")) {
    const rec = await readBody(req, 200_000);
    const id = decodeURIComponent(url.pathname.slice(13));
    if (!id || rec.id !== id) return send(res, 400, { error: "Identifiant invalide." });
    const h = (await readHist(u.id)).filter((x) => x.id !== id);
    h.push(rec);
    await writeJSON(histFile(u.id), h.slice(-1000));
    return send(res, 200, { ok: true });
  }
  if (route === "DELETE /api/history") { await writeJSON(histFile(u.id), []); return send(res, 200, { ok: true }); }

  if (route === "POST /api/subscribe") {
    const { offre, mois } = await readBody(req);
    const o = plans.offres.find((x) => x.id === offre && x.promo + x.prix > 0);
    const m = [1, 3, 6].includes(Number(mois)) ? Number(mois) : 1;
    if (!o) return send(res, 400, { error: "Offre inconnue." });
    if (db.requests.filter((r) => r.uid === u.id && r.status === "en attente").length >= 3) return send(res, 429, { error: "Vous avez déjà des demandes en attente." });
    const ref = "TCF-" + crypto.randomBytes(3).toString("hex").toUpperCase();
    const req2 = { id: ref, uid: u.id, email: u.email, name: u.name, offre: o.id, mois: m, montant: price(o, m), status: "en attente", t: Date.now() };
    db.requests.push(req2); await save();
    return send(res, 201, { ...req2, paiement: plans.paiement, devise: plans.devise });
  }
  if (route === "GET /api/subscribe") return send(res, 200, db.requests.filter((r) => r.uid === u.id).slice(-10).reverse());

  // ---------- Administration ----------
  if (url.pathname.startsWith("/api/admin/")) {
    if (u.role !== "admin") return send(res, 403, { error: "Réservé à l'administrateur." });
    if (route === "GET /api/admin/overview") {
      const users = Object.values(db.users).map(publicUser).sort((a, b) => (db.users[b.id].created || 0) - (db.users[a.id].created || 0));
      const blocked = Object.entries(db.blocked || {}).filter(([ip]) => blockedUntil(ip)).map(([ip, b]) => ({ ip, until: b.until, fails: b.fails, last: b.last, emails: b.emails || [] }));
      return send(res, 200, { users, requests: db.requests.slice().reverse().slice(0, 200), ai: HAS_KEY, model: HAS_KEY ? MODEL : null, blocked, maxFails: MAX_FAILS, blockMinutes: BLOCK_MIN });
    }
    if (route === "POST /api/admin/activate") {
      const { uid, offre, mois, request } = await readBody(req);
      const t = db.users[uid], o = plans.offres.find((x) => x.id === offre);
      if (!t || !o) return send(res, 400, { error: "Compte ou offre inconnu." });
      const m = Math.max(0, Math.min(24, Number(mois) || 0));
      const base = t.plan === o.id && t.until && t.until > Date.now() ? t.until : Date.now();
      t.plan = o.id; t.until = o.prix + o.promo === 0 || m === 0 ? null : base + m * 30 * DAY;
      if (request) { const r = db.requests.find((x) => x.id === request); if (r) { r.status = "payée"; r.paid = Date.now(); } }
      await save();
      return send(res, 200, publicUser(t));
    }
    if (route === "POST /api/admin/request") {
      const { id, status } = await readBody(req);
      const r = db.requests.find((x) => x.id === id);
      if (!r || !["en attente", "annulée", "payée"].includes(status)) return send(res, 400, { error: "Demande inconnue." });
      r.status = status; await save();
      return send(res, 200, r);
    }
    if (route === "POST /api/admin/unblock") {
      const { ip } = await readBody(req);
      if (db.blocked?.[ip]) { delete db.blocked[ip]; await save(); }
      return send(res, 200, { ok: true });
    }
    if (route === "POST /api/admin/reset") {
      const { uid } = await readBody(req);
      const t = db.users[uid];
      if (!t) return send(res, 400, { error: "Compte inconnu." });
      const temp = crypto.randomBytes(6).toString("base64url");
      t.pw = await hashPw(temp);
      for (const [k, s] of Object.entries(db.sessions)) if (s.uid === t.id) delete db.sessions[k];
      await save();
      return send(res, 200, { temp });
    }
  }
  return send(res, 404, { error: "not found" });
}
const promoOn = () => !plans.promo?.jusqu_au || new Date(plans.promo.jusqu_au + "T23:59:59") >= new Date();
function price(o, m) { const unit = promoOn() && o.promo ? o.promo : o.prix; return m === 1 ? unit : Math.round(unit * m * (m >= 6 ? 0.8 : m >= 3 ? 0.9 : 1)); }

// ---------- Fichiers ----------
async function files(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === "/") p = "/index.html";
  if (!PUBLIC.has(p) && !currentUser(req)) {
    if (p.endsWith(".html")) { res.writeHead(302, { Location: "/login.html" }); return res.end(); }
    return send(res, 401, "Connexion requise", "text/plain");
  }
  if (p === "/login.html" && currentUser(req) && url.searchParams.get("stay") !== "1") { res.writeHead(302, { Location: "/" }); return res.end(); }
  const full = path.normalize(path.join(ROOT, p));
  if (!full.startsWith(ROOT + path.sep)) return send(res, 403, "Interdit", "text/plain");
  try {
    if (!(await stat(full)).isFile()) throw 0;
    const data = await readFile(full);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(full)] || "application/octet-stream", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" });
    res.end(data);
  } catch { send(res, 404, "Introuvable", "text/plain"); }
}

await init();
const handler = async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname.startsWith("/api/")) await api(req, res, url); else await files(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : "Erreur interne" });
    if (!e.status) console.error(e);
  }
};
const server = TLS ? https.createServer({ cert: await readFile(TLS_CERT), key: await readFile(TLS_KEY) }, handler) : http.createServer(handler);
server.listen(PORT, () => console.log(`Prépa TCF : ${TLS ? "https" : "http"}://localhost:${PORT}  (IA ${HAS_KEY ? "activée, modèle " + MODEL : "désactivée : autocorrection sans IA"})`));
