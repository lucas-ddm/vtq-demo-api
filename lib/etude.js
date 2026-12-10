// Données et logique partagées par l'API REST et le serveur MCP (données fictives).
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

module.exports = { db, TOOLS, runTool };
