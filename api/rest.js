// API REST classique (GET, lecture seule) : les mêmes données que le serveur MCP.
const { runTool } = require("../lib/etude");

module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ erreur: "Lecture seule : seul GET est autorisé." });
  const q = req.query || {};
  const routes = {
    etude: () => runTool("getEtude", { id: q.id }),
    chiens: () => runTool("listChiens", { decision: q.decision, id: q.id }),
    pesees: () => runTool("listPesees", { chienId: q.chienId, statut: q.statut }),
    contrat: () => runTool("getContrat"),
  };
  const route = routes[q.r];
  if (!route) return res.status(404).json({ erreur: "Ressource inconnue", ressources: ["/etudes/GR-2026-04", "/chiens", "/pesees", "/contrat"] });
  const out = route();
  if (out && out.erreur) return res.status(404).json(out);
  return res.status(200).json(out);
};
