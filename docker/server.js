// Prépa TCF – serveur autonome (Docker).
// Sert la plateforme et relaie les demandes de correction vers l'API Claude.
// La clé ANTHROPIC_API_KEY reste côté serveur : elle n'est jamais envoyée au navigateur.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const PORT = Number(process.env.PORT || 8080);
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = process.env.CLAUDE_EFFORT || "medium";
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const client = HAS_KEY ? new Anthropic() : null;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".pdf": "application/pdf", ".svg": "image/svg+xml" };

// Limite simple : 30 appels IA par minute et par adresse IP.
const hits = new Map();
function allowed(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now); hits.set(ip, list);
  return list.length <= 30;
}

function send(res, code, body, type = "application/json; charset=utf-8") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req, max = 300_000) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > max) throw Object.assign(new Error("Requête trop volumineuse"), { status: 413 }); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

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

async function api(req, res) {
  if (req.url === "/api/health") return send(res, 200, { ai: HAS_KEY, model: HAS_KEY ? MODEL : null });
  if (req.url === "/api/sample" && req.method === "POST") {
    if (!client) return send(res, 503, { error: "Aucune clé API configurée (ANTHROPIC_API_KEY)." });
    const ip = req.socket.remoteAddress || "?";
    if (!allowed(ip)) return send(res, 429, { error: "Trop de demandes, réessayez dans une minute." });
    try {
      const { prompt } = await readBody(req);
      if (typeof prompt !== "string" || !prompt.trim()) return send(res, 400, { error: "prompt manquant" });
      const text = await askClaude(prompt);
      return send(res, 200, { text });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: "Limite de l'API atteinte, réessayez plus tard." });
      if (e instanceof Anthropic.AuthenticationError) return send(res, 401, { error: "Clé API invalide." });
      if (e instanceof Anthropic.APIConnectionError) return send(res, 502, { error: "Impossible de joindre l'API Claude." });
      if (e instanceof Anthropic.APIError) return send(res, 502, { error: `Erreur de l'API Claude (${e.status ?? "?"}).` });
      return send(res, e.status || 500, { error: e.message || "Erreur" });
    }
  }
  return send(res, 404, { error: "not found" });
}

async function files(req, res) {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  const full = path.normalize(path.join(ROOT, p));
  if (!full.startsWith(ROOT)) return send(res, 403, "Interdit", "text/plain");
  try {
    if (!(await stat(full)).isFile()) throw 0;
    const data = await readFile(full);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(full)] || "application/octet-stream" });
    res.end(data);
  } catch { send(res, 404, "Introuvable", "text/plain"); }
}

http.createServer((req, res) => (req.url.startsWith("/api/") ? api(req, res) : files(req, res)))
  .listen(PORT, () => console.log(`Prépa TCF : http://localhost:${PORT}  (IA ${HAS_KEY ? "activée, modèle " + MODEL : "désactivée : définissez ANTHROPIC_API_KEY"})`));
