import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowUpRight, Check, Clipboard, Code2, Copy, Download, ExternalLink, FileCode2, LoaderCircle, Play, RefreshCw, Rocket, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ForgeLogo } from "@/components/forge-logo";
import { AgentTeam } from "@/components/agent-team";
import { AppPreview } from "@/components/app-preview";
import { projectQueryOptions } from "@/lib/queries";
import { createMission, executeMission } from "@/lib/forge.functions";
import { downloadApp } from "@/lib/app-runtime";
import { formatProjectDate } from "@/lib/project-utils";

export const Route = createFileRoute("/studio/$projectId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(projectQueryOptions(params.projectId)),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.project.name ?? "Projet"} — Studio Forge IA` },
      { name: "description", content: `Modifiez ${loaderData?.project.name ?? "votre application"}, suivez les agents et publiez une nouvelle version.` },
      { property: "og:title", content: `${loaderData?.project.name ?? "Projet"} — Studio Forge IA` },
      { property: "og:description", content: "Atelier de modification et de publication d’application par agents IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

type CodeTab = "html" | "css" | "javascript" | "sqlite";

function StudioPage() {
  const { projectId } = Route.useParams();
  const { data } = useSuspenseQuery(projectQueryOptions(projectId));
  const { project, versions, missions, agents, databaseBase64 } = data;
  const latestMission = missions[0];
  const latestVersion = versions[0];
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [codeTab, setCodeTab] = useState<CodeTab>("html");
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const create = useServerFn(createMission);
  const execute = useServerFn(executeMission);

  useEffect(() => {
    if (latestVersion) setSelectedVersionId(latestVersion.id);
  }, [latestVersion]);

  const activeVersion = versions.find((version) => version.id === selectedVersionId) ?? latestVersion;
  const isActive = pending || latestMission?.status === "queued" || latestMission?.status === "running";
  const publicPath = `/apps/${project.slug}`;
  const code = useMemo(() => {
    if (!activeVersion) return "";
    if (codeTab === "html") return activeVersion.html_content;
    if (codeTab === "css") return activeVersion.css_content;
    if (codeTab === "javascript") return activeVersion.js_content;
    return activeVersion.sqlite_schema;
  }, [activeVersion, codeTab]);

  const copyPublicLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}${publicPath}`);
    toast.success("Lien public copié.");
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    toast.success("Code copié.");
  };

  const launchMission = async () => {
    if (instruction.trim().length < 8) {
      toast.error("Décris la modification à apporter.");
      return;
    }
    setPending(true);
    try {
      const created = await create({ data: { projectId, instruction: instruction.trim() } });
      setInstruction("");
      void execute({ data: { missionId: created.missionId } })
        .then(() => queryClient.invalidateQueries({ queryKey: ["forge-project", projectId] }))
        .catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["forge-project", projectId] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "La mission n’a pas pu démarrer.");
    } finally {
      setPending(false);
    }
  };

  const resumeMission = async () => {
    if (!latestMission) return;
    setPending(true);
    try {
      await execute({ data: { missionId: latestMission.id } });
      await queryClient.invalidateQueries({ queryKey: ["forge-project", projectId] });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex min-h-[72px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <ForgeLogo />
            <span className="hidden h-6 w-px bg-border sm:block" />
            <Link to="/" className="hidden rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground sm:block" aria-label="Retour aux projets"><ArrowLeft className="size-4" /></Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight">{project.name}</h1>
                <span className={`size-1.5 shrink-0 rounded-full ${project.status === "ready" ? "bg-success" : project.status === "error" ? "bg-destructive" : "animate-breathe bg-warning"}`} />
              </div>
              <p className="truncate font-mono text-[10px] text-muted-foreground">/{project.slug}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeVersion && <button type="button" onClick={() => downloadApp(activeVersion, databaseBase64, project.name)} className="hidden h-9 items-center gap-2 rounded-lg border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-foreground sm:flex"><Download className="size-3.5" /> Exporter</button>}
            <button type="button" onClick={copyPublicLink} disabled={!activeVersion} className="flex h-9 items-center gap-2 rounded-lg border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"><Copy className="size-3.5" /><span className="hidden sm:inline">Copier le lien</span></button>
            <a href={publicPath} target="_blank" rel="noreferrer" className={`flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground ${!activeVersion ? "pointer-events-none opacity-40" : ""}`}><ExternalLink className="size-3.5" /> Ouvrir <ArrowUpRight className="hidden size-3.5 sm:block" /></a>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-5 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-xl border bg-card p-1">
              <button type="button" onClick={() => setTab("preview")} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium ${tab === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}><Play className="size-3.5" /> Aperçu</button>
              <button type="button" onClick={() => setTab("code")} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium ${tab === "code" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}><Code2 className="size-3.5" /> Code</button>
            </div>
            {versions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="micro-label hidden text-muted-foreground sm:block">VERSION</span>
                <select value={activeVersion?.id ?? ""} onChange={(event) => setSelectedVersionId(event.target.value)} className="h-9 rounded-lg border bg-card px-3 font-mono text-xs text-foreground" aria-label="Choisir une version">
                  {versions.map((version) => <option key={version.id} value={version.id}>v{version.version_number} · {formatProjectDate(version.created_at)}</option>)}
                </select>
              </div>
            )}
          </div>

          {tab === "preview" && activeVersion ? (
            <AppPreview projectId={projectId} projectName={project.name} version={activeVersion} databaseBase64={databaseBase64} />
          ) : tab === "code" && activeVersion ? (
            <div className="overflow-hidden rounded-2xl border bg-sidebar soft-shadow">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sidebar-border px-3 py-3">
                <div className="flex flex-wrap gap-1">
                  {(["html", "css", "javascript", "sqlite"] as CodeTab[]).map((item) => <button key={item} type="button" onClick={() => setCodeTab(item)} className={`rounded-lg px-3 py-2 font-mono text-[11px] ${codeTab === item ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/50"}`}>{item === "javascript" ? "app.js" : item === "sqlite" ? "schema.sql" : item === "html" ? "index.html" : "styles.css"}</button>)}
                </div>
                <button type="button" onClick={copyCode} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"><Clipboard className="size-3.5" /> Copier</button>
              </div>
              <pre className="code-scroll h-[62vh] min-h-[520px] overflow-auto p-5 font-mono text-xs leading-6 text-sidebar-foreground/80"><code>{code}</code></pre>
            </div>
          ) : (
            <div className="forge-grid flex h-[62vh] min-h-[520px] flex-col items-center justify-center rounded-2xl border bg-card p-8 text-center soft-shadow">
              <div className="relative grid size-20 place-items-center rounded-3xl bg-secondary"><Sparkles className="size-8 text-success" /><span className="absolute inset-0 animate-breathe rounded-3xl border border-success" /></div>
              <h2 className="display-title mt-7 text-4xl">{latestMission?.status === "failed" ? "La mission peut reprendre." : "L’équipe est au travail."}</h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">{latestMission?.status === "failed" ? latestMission.error : "Les agents préparent la première version. Le suivi détaillé est visible dans le panneau latéral."}</p>
              {(latestMission?.status === "failed" || latestMission?.status === "queued") && <button type="button" onClick={resumeMission} disabled={pending} className="mt-6 flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"><RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} /> Relancer la mission</button>}
            </div>
          )}

          {activeVersion && <div className="mt-4 flex items-start gap-3 rounded-2xl border bg-card p-4"><span className="grid size-8 shrink-0 place-items-center rounded-xl bg-secondary"><Check className="size-4 text-success" /></span><div><p className="text-xs font-semibold">Version {activeVersion.version_number} publiée</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{activeVersion.summary}</p></div></div>}
        </section>

        <aside className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-2xl bg-sidebar soft-shadow">
            <div className="flex items-center justify-between border-b border-sidebar-border px-5 py-4"><div><p className="micro-label text-sidebar-foreground/45">MISSION EN COURS</p><p className="mt-1 text-sm font-semibold text-sidebar-foreground">Équipe de production</p></div><span className={`size-2 rounded-full ${isActive ? "animate-breathe bg-sidebar-primary" : "bg-sidebar-primary"}`} /></div>
            <div className="p-2"><AgentTeam runs={agents} compact /></div>
          </div>

          <div className="rounded-2xl border bg-card p-4 soft-shadow">
            <div className="mb-3 flex items-center gap-2"><Sparkles className="size-4 text-success" /><h2 className="text-sm font-semibold">Modifier l’application</h2></div>
            <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} disabled={isActive} placeholder={`Ex. Améliore ${project.name} avec…`} className="min-h-[120px] w-full resize-none rounded-xl border-0 bg-secondary/70 p-4 text-sm leading-6 placeholder:text-muted-foreground disabled:opacity-60" maxLength={6000} aria-label="Nouvelle mission de modification" />
            <button type="button" onClick={launchMission} disabled={isActive} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-foreground transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50">
              {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}{isActive ? "Mission en cours…" : "Envoyer à l’équipe"}
            </button>
            <p className="mt-3 text-center text-[10px] leading-4 text-muted-foreground">Une nouvelle version sera créée sans effacer l’historique.</p>
          </div>

          {latestMission?.status === "failed" && activeVersion && <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4"><p className="text-xs font-semibold text-destructive">Dernière mission interrompue</p><p className="mt-1 text-xs leading-5 text-muted-foreground">La version publiée reste disponible. Tu peux relancer la même demande.</p><button type="button" onClick={resumeMission} disabled={pending} className="mt-3 flex items-center gap-2 text-xs font-semibold text-destructive"><RefreshCw className="size-3.5" /> Relancer</button></div>}

          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Historique des missions</h2><FileCode2 className="size-4 text-muted-foreground" /></div>
            <div className="mt-4 space-y-4">
              {missions.slice(0, 5).map((mission) => <div key={mission.id} className="border-l pl-4"><div className="flex items-center justify-between gap-2"><span className={`micro-label ${mission.status === "completed" ? "text-success" : mission.status === "failed" ? "text-destructive" : "text-warning"}`}>{mission.status === "completed" ? "TERMINÉE" : mission.status === "failed" ? "INTERROMPUE" : "EN COURS"}</span><span className="font-mono text-[9px] text-muted-foreground">{formatProjectDate(mission.created_at)}</span></div><p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{mission.instruction}</p></div>)}
            </div>
          </div>

          <a href={publicPath} target="_blank" rel="noreferrer" className="group flex items-center justify-between rounded-2xl border bg-secondary p-4"><div className="flex items-center gap-3"><Rocket className="size-4 text-success" /><div><p className="text-xs font-semibold">Application en ligne</p><p className="mt-0.5 font-mono text-[10px] text-muted-foreground">/apps/{project.slug}</p></div></div><ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></a>
        </aside>
      </main>
    </div>
  );
}
