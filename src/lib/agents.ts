export const AGENT_TEAM = [
  { key: "orchestrator", name: "Léo", role: "Chef de projet", mission: "Comprend, planifie et coordonne" },
  { key: "designer", name: "Maya", role: "Design", mission: "Crée l’identité et l’expérience" },
  { key: "frontend", name: "Noa", role: "Frontend", mission: "Construit les écrans et interactions" },
  { key: "database", name: "Sacha", role: "Base de données", mission: "Modélise et protège les données" },
  { key: "publisher", name: "Jules", role: "Publication", mission: "Contrôle, assemble et publie" },
] as const;

export type AgentKey = (typeof AGENT_TEAM)[number]["key"];
