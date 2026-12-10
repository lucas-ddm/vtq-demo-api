// Serveur MCP minimal (transport Streamable HTTP, sans état) pour la démo GR-2026-04.
// Données entièrement fictives, en lecture seule.
const db = require("../db.json");

const TOOLS = [
  {
    name: "getEtude",
    description:
      "Situation de l'étude GR-2026-04 : chiens inclus et exclus, pesées attendues, saisies et validées, date de situation. L'avancement = pesées validées ÷ pesées attendues.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Identifiant de l'étude, par exemple GR-2026-04" } },
    },
  },
  {
    name: "listChiens",
    description:
      "Liste les chiens de l'étude (identifiant, nom, décision inclus/exclu, code du motif d'exclusion, commentaire). Filtrable par décision ou par identifiant.",
    inputSchema: {
      type: "object",
      properties: {
        decision: { type: "string", enum: ["inclus", "exclu"], description: "inclus ou exclu" },
        id: { type: "string", description: "Identifiant du chien, par exemple BG-04" },
      },
    },
  },
  {
    name: "listPesees",
    description:
      "Liste les pesées hebdomadaires (chienId, semaine 1 à 4, poids en kg, statut « validée » ou « à valider »). Filtrable par chien ou par statut.",
    inputSchema: {
      type: "object",
      properties: {
        chienId: { type: "string", description: "Identifiant du chien, par exemple BG-04" },
        statut: { type: "string", enum: ["validée", "à valider"] },
      },
    },
  },
  {
    name: "getContrat",
    description:
      "Contrat de données de l'étude : sens, unité et valeurs autorisées de chaque champ (par exemple le poids doit être en kg entre 8 et 18). À consulter avant d'accepter toute nouvelle valeur.",
    inputSchema: { type: "object", properties: {} },
  },
];

const norm = (s) => String(s || "").trim().toUpperCase();

function runTool(name, args = {}) {
  switch (name) {
    case "getEtude": {
      const id = args.id ? norm(args.id) : "GR-2026-04";
      const e = db.etudes.find((x) => norm(x.id) === id);
      return e || { erreur: `Étude ${id} introuvable. Étude disponible : GR-2026-04.` };
    }
    case "listChiens":
      return db.chiens.filter(
        (c) =>
          (!args.decision || c.decision === String(args.decision).toLowerCase()) &&
          (!args.id || norm(c.id) === norm(args.id))
      );
    case "listPesees":
      return db.pesees.filter(
        (p) => (!args.chienId || norm(p.chienId) === norm(args.chienId)) && (!args.statut || p.statut === args.statut)
      );
    case "getContrat":
      return db.contrat;
    default:
      return null;
  }
}

function handle(msg) {
  const { id, method, params = {} } = msg;
  if (id === undefined || id === null) return null; // notification : pas de réponse
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const err = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: params.protocolVersion || "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "etude-GR-2026-04", version: "1.0.0" },
        instructions: "API de l'étude GR-2026-04 (données fictives, lecture seule).",
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const out = runTool(params.name, params.arguments || {});
      if (out === null) return err(-32602, `Outil inconnu : ${params.name}`);
      return ok({ content: [{ type: "text", text: JSON.stringify(out, null, 1) }], isError: false });
    }
    default:
      return err(-32601, `Méthode non prise en charge : ${method}`);
  }
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET") {
    // Pas de flux SSE côté serveur ; une page lisible pour vérifier que le service répond.
    if ((req.headers.accept || "").includes("text/event-stream")) return res.status(405).end();
    return res.status(200).json({ service: "MCP étude GR-2026-04", outils: TOOLS.map((t) => t.name) });
  }
  if (req.method === "DELETE") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).end();

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body) {
    return res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON invalide" } });
  }
  const replies = (Array.isArray(body) ? body : [body]).map(handle).filter(Boolean);
  if (replies.length === 0) return res.status(202).end();
  return res.status(200).json(Array.isArray(body) ? replies : replies[0]);
};
