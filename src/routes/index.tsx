import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ArrowUpRight, Check, Code2, Database, FileCode2, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ForgeLogo } from "@/components/forge-logo";
import { AgentTeam } from "@/components/agent-team";
import { projectsQueryOptions } from "@/lib/queries";
import { createMission, executeMission } from "@/lib/forge.functions";
import { formatProjectDate } from "@/lib/project-utils";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQueryOptions),
  head: () => ({
    meta: [
      { title: "Forge IA — Atelier de création d’applications" },
      { name: "description", content: "Décrivez votre mission : cinq agents IA créent et publient votre application HTML, CSS, JavaScript et SQLite, sans connexion." },
      { property: "og:title", content: "Forge IA — Une mission, cinq agents, votre application" },
      { property: "og:description", content: "Créez, modifiez et publiez vos applications avec une équipe d’agents IA spécialisés." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const examples = [
  "Un gestionnaire de dépenses avec graphiques et catégories",
  "Un site de réservation pour un coach sportif",
  "Un inventaire de stock avec alertes et recherche",
];

function Index() {
  const { data: projects } = useSuspenseQuery(projectsQueryOptions);
  const [instruction, setInstruction] = useState("");
  const [projectName, setProjectName] = useState("");
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useServerFn(createMission);
  const execute = useServerFn(executeMission);

  const launchMission = async () => {
    if (instruction.trim().length < 8) {
      toast.error("Décris ton idée en quelques mots pour lancer la mission.");
      return;
    }
    setPending(true);
    try {
      const created = await create({ data: { instruction: instruction.trim(), ...(projectName.trim() ? { projectName: projectName.trim() } : {}) } });
      void execute({ data: { missionId: created.missionId } }).catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["forge-projects"] });
      await navigate({ to: "/studio/$projectId", params: { projectId: created.projectId } });
    } catch {
      toast.error("La mission n’a pas pu être créée. Réessaie dans un instant.");
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/90">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8">
          <ForgeLogo />
          <div className="flex items-center gap-5">
            <a href="#projets" className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block">Mes projets</a>
            <span className="flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              <span className="hidden sm:inline">Équipe disponible</span><span className="sm:hidden">5 agents</span>
            </span>
          </div>
        </div>
      </header>

      <main>
        <section className="forge-grid border-b">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)] lg:gap-14 lg:py-20">
            <div className="animate-enter">
              <div className="mb-6 flex items-center gap-3">
                <span className="micro-label rounded-full border bg-card px-3 py-1.5 text-muted-foreground">ATELIER D’APPLICATIONS</span>
                <span className="hidden h-px w-12 bg-border sm:block" />
                <span className="micro-label hidden text-success sm:block">SANS CONNEXION</span>
              </div>
              <h1 className="max-w-[760px] text-[clamp(2.8rem,6.2vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.065em]">
                Une mission.<br />Cinq agents.<br /><span className="display-title font-normal text-success">Votre application.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Décrivez ce que vous voulez. Forge IA organise l’équipe, écrit le code et vous donne un lien prêt à partager.
              </p>

              <div className="mt-9 overflow-hidden rounded-[26px] border bg-card soft-shadow">
                <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="size-4 text-success" />
                    <span className="micro-label font-medium">NOUVELLE MISSION</span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground">HTML · CSS · JS · SQLITE</span>
                </div>
                <div className="p-4 sm:p-5">
                  <textarea
                    value={instruction}
                    onChange={(event) => setInstruction(event.target.value)}
                    placeholder="Ex. Crée une application pour gérer mes rendez-vous clients, avec un calendrier, des rappels et une vue mobile…"
                    className="min-h-[150px] w-full resize-none rounded-2xl border-0 bg-secondary/70 p-5 text-[15px] leading-7 text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
                    maxLength={6000}
                    aria-label="Description de la mission"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {examples.map((example, index) => (
                      <button key={example} type="button" onClick={() => setInstruction(example)} className="rounded-full border bg-card px-3 py-1.5 text-left text-[11px] text-muted-foreground transition-colors hover:border-success hover:text-foreground">
                        {["Gestion", "Réservation", "Inventaire"][index]}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <input
                      value={projectName}
                      onChange={(event) => setProjectName(event.target.value)}
                      placeholder="Nom du projet (facultatif)"
                      maxLength={80}
                      className="h-12 min-w-0 flex-1 rounded-xl border bg-card px-4 text-sm placeholder:text-muted-foreground"
                      aria-label="Nom du projet"
                    />
                    <button
                      type="button"
                      onClick={launchMission}
                      disabled={pending}
                      className="group flex h-12 items-center justify-center gap-3 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70"
                    >
                      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4 text-accent" />}
                      {pending ? "Préparation…" : "Confier la mission"}
                      {!pending && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <aside className="animate-enter overflow-hidden rounded-[26px] bg-sidebar soft-shadow [animation-delay:100ms] lg:self-start">
              <div className="border-b border-sidebar-border p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="micro-label text-sidebar-foreground/50">VOTRE ÉQUIPE</span>
                    <span className="flex items-center gap-2 text-xs text-sidebar-primary"><span className="size-1.5 animate-breathe rounded-full bg-sidebar-primary" /> En ligne</span>
                </div>
                <h2 className="display-title mt-5 text-4xl text-sidebar-foreground">Cinq expertises.<br /><em className="text-sidebar-primary">Un seul objectif.</em></h2>
              </div>
              <div className="p-3 sm:p-4"><AgentTeam /></div>
              <div className="grid grid-cols-3 border-t border-sidebar-border">
                {[{ icon: FileCode2, label: "Code source" }, { icon: Database, label: "Data SQLite" }, { icon: Check, label: "Lien publié" }].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex flex-col items-center gap-2 border-r border-sidebar-border py-5 last:border-r-0">
                    <Icon className="size-4 text-sidebar-primary" /><span className="text-[10px] text-sidebar-foreground/55">{label}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

        <section id="projets" className="mx-auto max-w-[1440px] scroll-mt-6 px-5 py-14 sm:px-8 sm:py-20">
          <div className="flex items-end justify-between gap-4">
            <div><p className="micro-label text-success">VOS CRÉATIONS</p><h2 className="display-title mt-2 text-4xl sm:text-5xl">Reprendre un projet</h2></div>
            <span className="font-mono text-xs text-muted-foreground">{projects.length} PROJET{projects.length > 1 ? "S" : ""}</span>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Link key={project.id} to="/studio/$projectId" params={{ projectId: project.id }} className="group rounded-3xl border bg-card p-6 transition-all hover:-translate-y-1 hover:border-success lift-shadow">
                <div className="flex items-start justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-secondary-foreground"><Code2 className="size-5" /></span>
                  <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-success" />
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight">{project.name}</h3>
                <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">{project.description}</p>
                <div className="mt-6 flex items-center justify-between border-t pt-4">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className={`size-1.5 rounded-full ${project.status === "ready" ? "bg-success" : project.status === "error" ? "bg-destructive" : "animate-breathe bg-warning"}`} />{project.status === "ready" ? "Publié" : project.status === "error" ? "À reprendre" : "En cours"}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{formatProjectDate(project.updated_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Forge IA — vos idées, concrètes.</p><p className="font-mono text-[10px]">LIBRE D’ACCÈS · DONNÉES PERSISTANTES · CODE EXPORTABLE</p>
        </div>
      </footer>
    </div>
  );
}
