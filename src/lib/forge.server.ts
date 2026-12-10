import { createClient } from "@supabase/supabase-js";
import { streamResponse } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { AGENT_TEAM } from "./agents";
import type {
  AgentRunDTO,
  MissionCreation,
  MissionDTO,
  ProjectSummary,
  ProjectWorkspace,
  PublicApp,
  VersionDTO,
} from "./forge-types";
import { isValidDatabasePayload, slugifyProjectName } from "./project-utils";

const MODEL = "openai/gpt-6-astra" as const;

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    description: { type: "string" },
    summary: { type: "string" },
    features: { type: "array", items: { type: "string" } },
    visual_direction: { type: "string" },
  },
  required: ["name", "description", "summary", "features", "visual_direction"],
  additionalProperties: false,
};

const DESIGN_SCHEMA = {
  type: "object",
  properties: { css: { type: "string" }, notes: { type: "string" } },
  required: ["css", "notes"],
  additionalProperties: false,
};

const DATABASE_SCHEMA = {
  type: "object",
  properties: { schema: { type: "string" }, notes: { type: "string" } },
  required: ["schema", "notes"],
  additionalProperties: false,
};

const FRONTEND_SCHEMA = {
  type: "object",
  properties: {
    html: { type: "string" },
    javascript: { type: "string" },
    summary: { type: "string" },
  },
  required: ["html", "javascript", "summary"],
  additionalProperties: false,
};

const PUBLICATION_SCHEMA = {
  type: "object",
  properties: {
    html: { type: "string" },
    css: { type: "string" },
    javascript: { type: "string" },
    schema: { type: "string" },
    summary: { type: "string" },
  },
  required: ["html", "css", "javascript", "schema", "summary"],
  additionalProperties: false,
};

interface PlanResult {
  name: string;
  description: string;
  summary: string;
  features: string[];
  visual_direction: string;
}

interface DesignResult {
  css: string;
  notes: string;
}

interface DatabaseResult {
  schema: string;
  notes: string;
}

interface FrontendResult {
  html: string;
  javascript: string;
  summary: string;
}

interface PublicationResult {
  html: string;
  css: string;
  javascript: string;
  schema: string;
  summary: string;
}

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function unwrap<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("Donnée introuvable.");
  return data;
}

async function generateJson<T>(
  missionId: string,
  agentKey: string,
  schemaName: string,
  schema: Record<string, unknown>,
  instructions: string,
  prompt: string,
  maxOutputTokens: number,
): Promise<T> {
  const stream = await streamResponse(
    {
      model: MODEL,
      instructions,
      input: [
        {
          role: "user",
          content: `${prompt}\n\nRéponds uniquement avec un objet JSON valide qui respecte le schéma demandé. Aucun markdown.`,
        },
      ],
      text: {
        format: { type: "json_schema", name: schemaName, schema, strict: true },
      },
      reasoning: { effort: "medium" },
      max_output_tokens: maxOutputTokens,
    },
    { runId: missionId, metadata: { agent: agentKey, surface: "forge-studio" } },
  );

  let output = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") output += event.delta;
  }

  const cleaned = output.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error(`Réponse JSON vide pour ${agentKey}.`);
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

async function updateAgent(
  missionId: string,
  agentKey: string,
  status: "queued" | "running" | "completed" | "failed",
  detail: string,
) {
  const { error } = await publicClient()
    .from("agent_runs")
    .update({
      status,
      detail,
      completed_at: status === "completed" || status === "failed" ? new Date().toISOString() : null,
    })
    .eq("mission_id", missionId)
    .eq("agent_key", agentKey);
  if (error) throw new Error(error.message);
}

function currentCode(version: VersionDTO | null): string {
  if (!version) return "Aucune version existante : il s'agit d'une création.";
  return JSON.stringify({
    html: version.html_content,
    css: version.css_content,
    javascript: version.js_content,
    sqlite_schema: version.sqlite_schema,
  });
}

const RUNTIME_CONTRACT = `
L'application sera exécutée dans une page HTML autonome. Le HTML demandé est uniquement le contenu de <body>, sans <html>, <head>, <style> ni <script>.
Le moteur SQLite sql.js est fourni. Ne charge aucune autre bibliothèque et n'utilise ni localStorage ni sessionStorage.
Le script expose window.forgeReady, une Promise qui résout l'API suivante :
- await forgeReady puis db.exec(sql, params?) pour créer le schéma ;
- db.run(sql, params?) pour INSERT, UPDATE, DELETE ;
- db.all(sql, params?) qui retourne un tableau d'objets ;
- db.get(sql, params?) qui retourne un objet ou null ;
- db.save() pour forcer la sauvegarde.
Toute initialisation doit se faire dans forgeReady.then(async (db) => { ... }). Le schéma et les données d'exemple doivent être idempotents (CREATE TABLE IF NOT EXISTS, INSERT seulement si absent).
Toutes les actions visibles doivent fonctionner réellement. Aucun bouton factice, aucun texte de démonstration générique. Interface française, responsive mobile et ordinateur, accessible, soignée et complète.
N'utilise pas d'images externes sauf si elles sont indispensables. Privilégie les icônes SVG inline et une direction visuelle distinctive.
`;

function cleanHtml(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z-]+\s*=\s*(["']).*?\1/gi, "")
    .trim();
}

export async function listProjectRecords(): Promise<ProjectSummary[]> {
  const { data, error } = await publicClient()
    .from("projects")
    .select("id, name, slug, brief, description, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  return unwrap(data, error);
}

export async function getProjectRecord(projectId: string): Promise<ProjectWorkspace> {
  const client = publicClient();
  const { data: project, error: projectError } = await client
    .from("projects")
    .select("id, name, slug, brief, description, status, updated_at")
    .eq("id", projectId)
    .single();
  const safeProject = unwrap(project, projectError);

  const [{ data: versions, error: versionsError }, { data: missions, error: missionsError }] =
    await Promise.all([
      client.from("versions").select("*").eq("project_id", projectId).order("version_number", { ascending: false }).limit(30),
      client.from("missions").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(12),
    ]);
  const safeVersions = unwrap(versions, versionsError);
  const safeMissions = unwrap(missions, missionsError);
  const latestMission = safeMissions[0];

  let agents: AgentRunDTO[] = [];
  if (latestMission) {
    const { data, error } = await client
      .from("agent_runs")
      .select("id, mission_id, agent_key, agent_name, status, detail, position, completed_at")
      .eq("mission_id", latestMission.id)
      .order("position");
    agents = unwrap(data, error);
  }

  const { data: database, error: databaseError } = await client
    .from("app_databases")
    .select("data_base64")
    .eq("project_id", projectId)
    .maybeSingle();
  if (databaseError) throw new Error(databaseError.message);

  return {
    project: safeProject,
    versions: safeVersions,
    missions: safeMissions,
    agents,
    databaseBase64: database?.data_base64 ?? "",
  };
}

export async function getPublicAppRecord(slug: string): Promise<PublicApp> {
  const client = publicClient();
  const { data: project, error: projectError } = await client
    .from("projects")
    .select("id, name, slug, brief, description, status, updated_at")
    .eq("slug", slug)
    .single();
  const safeProject = unwrap(project, projectError);
  const { data: version, error: versionError } = await client
    .from("versions")
    .select("*")
    .eq("project_id", safeProject.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .single();
  const safeVersion = unwrap(version, versionError);
  const { data: database, error: databaseError } = await client
    .from("app_databases")
    .select("data_base64")
    .eq("project_id", safeProject.id)
    .maybeSingle();
  if (databaseError) throw new Error(databaseError.message);
  return { project: safeProject, version: safeVersion, databaseBase64: database?.data_base64 ?? "" };
}

export async function createMissionRecord(input: {
  projectId?: string | undefined;
  projectName?: string | undefined;
  instruction: string;
}): Promise<MissionCreation> {
  const client = publicClient();
  let projectId = input.projectId;

  if (projectId) {
    const { data: active, error: activeError } = await client
      .from("missions")
      .select("id")
      .eq("project_id", projectId)
      .in("status", ["queued", "running"])
      .limit(1);
    if (activeError) throw new Error(activeError.message);
    if (active && active.length > 0) throw new Error("Une mission est déjà en cours sur ce projet.");
  } else {
    const id = crypto.randomUUID();
    const requestedName = input.projectName?.trim() || "Nouveau projet";
    const baseSlug = input.projectName?.trim() ? slugifyProjectName(requestedName) : `projet-${id.slice(0, 8)}`;
    const { data, error } = await client
      .from("projects")
      .insert({
        id,
        name: requestedName,
        slug: baseSlug,
        brief: input.instruction,
        description: "Mission en cours de préparation",
        status: "building",
      })
      .select("id")
      .single();
    projectId = unwrap(data, error).id;
  }

  if (!projectId) throw new Error("Projet introuvable.");
  const { data: project, error: projectError } = await client
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .single();
  unwrap(project, projectError);

  const { data: mission, error: missionError } = await client
    .from("missions")
    .insert({ project_id: projectId, instruction: input.instruction, status: "queued" })
    .select("id")
    .single();
  const missionId = unwrap(mission, missionError).id;
  const { error: agentsError } = await client.from("agent_runs").insert(
    AGENT_TEAM.map((agent, position) => ({
      mission_id: missionId,
      agent_key: agent.key,
      agent_name: agent.name,
      status: "queued",
      detail: "En attente",
      position,
    })),
  );
  if (agentsError) throw new Error(agentsError.message);
  await client.from("projects").update({ status: "building", updated_at: new Date().toISOString() }).eq("id", projectId);
  return { projectId, missionId };
}

export async function executeMissionRecord(missionId: string) {
  const client = publicClient();
  const activeAgents = new Set<string>();
  let projectId = "";
  let slug = "";
  let hadPreviousVersion = false;

  const startAgent = async (key: string, detail: string) => {
    activeAgents.add(key);
    await updateAgent(missionId, key, "running", detail);
  };
  const finishAgent = async (key: string, detail: string) => {
    activeAgents.delete(key);
    await updateAgent(missionId, key, "completed", detail);
  };

  try {
    const { data: mission, error: missionError } = await client
      .from("missions")
      .select("*")
      .eq("id", missionId)
      .single();
    const safeMission = unwrap(mission, missionError) as MissionDTO;
    if (safeMission.status === "completed") return { ok: true as const, slug: "" };
    if (safeMission.status === "running") throw new Error("Cette mission est déjà en cours.");
    projectId = safeMission.project_id;
    await client.from("missions").update({ status: "running", error: null }).eq("id", missionId);

    const { data: project, error: projectError } = await client
      .from("projects")
      .select("id, name, slug, brief, description, status, updated_at")
      .eq("id", projectId)
      .single();
    const safeProject = unwrap(project, projectError);
    slug = safeProject.slug;
    const { data: previousVersion } = await client
      .from("versions")
      .select("*")
      .eq("project_id", projectId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    hadPreviousVersion = Boolean(previousVersion);

    await startAgent("orchestrator", "Analyse de la mission et répartition du travail");
    const plan = await generateJson<PlanResult>(
      missionId,
      "orchestrator",
      "mission_plan",
      PLAN_SCHEMA,
      "Tu es Léo, chef de projet IA senior. Tu transformes une mission en plan d'application concret, réalisable et utile. Pour une modification, conserve l'identité et les fonctionnalités existantes sauf demande contraire.",
      `MISSION UTILISATEUR :\n${safeMission.instruction}\n\nPROJET : ${safeProject.name}\n\nCODE ACTUEL :\n${currentCode(previousVersion)}\n\nProduis un nom court et mémorable, une description française d'une phrase, un résumé de mission, les fonctionnalités prioritaires et une direction visuelle précise.`,
      2500,
    );
    await finishAgent("orchestrator", plan.summary);

    const isTemporaryProject = safeProject.name === "Nouveau projet";
    if (isTemporaryProject) {
      const candidate = slugifyProjectName(plan.name);
      const { data: conflict } = await client.from("projects").select("id").eq("slug", candidate).maybeSingle();
      slug = conflict && conflict.id !== projectId ? `${candidate}-${projectId.slice(0, 6)}` : candidate;
    }
    await client
      .from("projects")
      .update({
        name: isTemporaryProject ? plan.name.slice(0, 80) : safeProject.name,
        slug,
        description: plan.description,
        status: "building",
        updated_at: new Date().toISOString(),
      })
      .eq("id", projectId);

    await startAgent("designer", "Création de la direction visuelle et du design responsive");
    await startAgent("database", "Conception du schéma SQLite et des données initiales");
    const [designOutcome, databaseOutcome] = await Promise.allSettled([
      generateJson<DesignResult>(
        missionId,
        "designer",
        "design_system",
        DESIGN_SCHEMA,
        `Tu es Maya, directrice artistique et designer produit. Crée du CSS complet, original et très soigné. Pas de framework, pas de violet générique, pas de dégradé décoratif gratuit. Utilise des variables CSS, une typographie système élégante, des états hover/focus, une grille responsive et des animations discrètes. ${RUNTIME_CONTRACT}`,
        `PLAN :\n${JSON.stringify(plan)}\n\nMISSION :\n${safeMission.instruction}\n\nCSS ACTUEL :\n${previousVersion?.css_content ?? "Aucun"}\n\nRetourne le CSS complet et une note courte.`,
        9000,
      ),
      generateJson<DatabaseResult>(
        missionId,
        "database",
        "sqlite_schema",
        DATABASE_SCHEMA,
        `Tu es Sacha, ingénieur SQLite. Conçois un schéma relationnel simple, robuste et idempotent pour sql.js. Utilise des clés primaires, des contraintes et des requêtes paramétrables. Prévois des données initiales réalistes en français, sans doublon à chaque ouverture. ${RUNTIME_CONTRACT}`,
        `PLAN :\n${JSON.stringify(plan)}\n\nMISSION :\n${safeMission.instruction}\n\nSCHÉMA ACTUEL :\n${previousVersion?.sqlite_schema ?? "Aucun"}\n\nRetourne le SQL complet et une note courte.`,
        5000,
      ),
    ]);

    if (designOutcome.status === "rejected" || databaseOutcome.status === "rejected") {
      if (designOutcome.status === "rejected") await updateAgent(missionId, "designer", "failed", "Le design n’a pas pu être généré");
      if (databaseOutcome.status === "rejected") await updateAgent(missionId, "database", "failed", "Le schéma n’a pas pu être généré");
      throw new Error("Une étape spécialisée a échoué.");
    }
    const design = designOutcome.value;
    const database = databaseOutcome.value;
    await finishAgent("designer", design.notes);
    await finishAgent("database", database.notes);

    await startAgent("frontend", "Développement des écrans et des interactions réelles");
    const frontend = await generateJson<FrontendResult>(
      missionId,
      "frontend",
      "frontend_implementation",
      FRONTEND_SCHEMA,
      `Tu es Noa, développeur frontend expert en HTML, CSS et JavaScript vanilla. Écris un code propre, lisible, sans framework, parfaitement intégré au CSS et au schéma fournis. Gère les formulaires, validations, états vides, erreurs et confirmations utiles. Toutes les données métier passent par SQLite. ${RUNTIME_CONTRACT}`,
      `PLAN :\n${JSON.stringify(plan)}\n\nMISSION :\n${safeMission.instruction}\n\nCSS DE MAYA :\n${design.css}\n\nSCHÉMA SQLITE DE SACHA :\n${database.schema}\n\nVERSION PRÉCÉDENTE :\n${currentCode(previousVersion)}\n\nRetourne le HTML de body et le JavaScript complet. Le JavaScript doit obligatoirement utiliser forgeReady et SQLite.`,
      18000,
    );
    await finishAgent("frontend", frontend.summary);

    await startAgent("publisher", "Revue du code, vérification des interactions et publication");
    const publication = await generateJson<PublicationResult>(
      missionId,
      "publisher",
      "published_application",
      PUBLICATION_SCHEMA,
      `Tu es Jules, ingénieur qualité et responsable publication. Relis tout, corrige les incohérences HTML/CSS/JS/SQL, les erreurs de sélecteurs, les actions non branchées et les problèmes responsive. Ne supprime pas les fonctionnalités. Vérifie que forgeReady initialise le schéma et que chaque mutation sauvegarde SQLite. Retourne la version finale complète, pas un rapport. ${RUNTIME_CONTRACT}`,
      `MISSION :\n${safeMission.instruction}\n\nPLAN :\n${JSON.stringify(plan)}\n\nLIVRAISON FRONTEND :\n${JSON.stringify(frontend)}\n\nCSS :\n${design.css}\n\nSCHEMA :\n${database.schema}\n\nVERSION PRÉCÉDENTE :\n${currentCode(previousVersion)}\n\nPublie le code final corrigé.`,
      22000,
    );

    const html = cleanHtml(publication.html);
    if (!html || !publication.css.trim() || !publication.schema.trim()) throw new Error("La version publiée est incomplète.");
    let javascript = publication.javascript.trim();
    if (!javascript.includes("forgeReady")) javascript = `window.forgeReady.then(async (db) => {\n${javascript}\n});`;
    if (html.length > 300_000 || publication.css.length > 300_000 || javascript.length > 500_000) {
      throw new Error("Le code généré dépasse la taille autorisée.");
    }

    const versionNumber = (previousVersion?.version_number ?? 0) + 1;
    const { error: versionError } = await client.from("versions").insert({
      project_id: projectId,
      mission_id: missionId,
      version_number: versionNumber,
      html_content: html,
      css_content: publication.css,
      js_content: javascript,
      sqlite_schema: publication.schema,
      summary: publication.summary,
    });
    if (versionError) throw new Error(versionError.message);

    await finishAgent("publisher", publication.summary);
    await client
      .from("missions")
      .update({ status: "completed", summary: publication.summary, completed_at: new Date().toISOString() })
      .eq("id", missionId);
    await client
      .from("projects")
      .update({ status: "ready", description: plan.description, updated_at: new Date().toISOString() })
      .eq("id", projectId);
    return { ok: true as const, slug };
  } catch (error) {
    console.error("Forge mission failed", missionId, error);
    await Promise.all(
      [...activeAgents].map((key) => updateAgent(missionId, key, "failed", "Étape interrompue").catch(() => undefined)),
    );
    if (projectId) {
      await client
        .from("projects")
        .update({ status: hadPreviousVersion ? "ready" : "error", updated_at: new Date().toISOString() })
        .eq("id", projectId);
    }
    await client
      .from("missions")
      .update({
        status: "failed",
        error: "L’équipe n’a pas pu terminer cette mission. Tu peux la relancer sans reformuler ton idée.",
        completed_at: new Date().toISOString(),
      })
      .eq("id", missionId);
    return {
      ok: false as const,
      slug,
      error: "La mission a été interrompue. Vérifie le détail puis relance-la.",
    };
  }
}

export async function saveDatabaseRecord(projectId: string, dataBase64: string) {
  if (!isValidDatabasePayload(dataBase64)) throw new Error("La base SQLite envoyée est invalide ou trop volumineuse.");
  const client = publicClient();
  const { data: existing } = await client
    .from("app_databases")
    .select("project_id")
    .eq("project_id", projectId)
    .maybeSingle();
  const query = existing
    ? client.from("app_databases").update({ data_base64: dataBase64, updated_at: new Date().toISOString() }).eq("project_id", projectId)
    : client.from("app_databases").insert({ project_id: projectId, data_base64: dataBase64 });
  const { error } = await query;
  if (error) throw new Error(error.message);
  return { ok: true };
}
