// Serveur MCP minimal (transport Streamable HTTP, sans état) pour la démo GR-2026-04.
// Données entièrement fictives, en lecture seule.
const { TOOLS, runTool } = require("../lib/etude");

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
