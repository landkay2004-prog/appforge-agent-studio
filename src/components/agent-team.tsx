import { Check, Circle, Code2, Database, LoaderCircle, Palette, Rocket, Workflow, X } from "lucide-react";
import { AGENT_TEAM } from "@/lib/agents";
import type { AgentRunDTO } from "@/lib/forge-types";

const icons = {
  orchestrator: Workflow,
  designer: Palette,
  frontend: Code2,
  database: Database,
  publisher: Rocket,
};

export function AgentTeam({ runs = [], compact = false }: { runs?: AgentRunDTO[]; compact?: boolean }) {
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      {AGENT_TEAM.map((agent, index) => {
        const Icon = icons[agent.key];
        const run = runs.find((item) => item.agent_key === agent.key);
        const status = run?.status ?? "idle";
        return (
          <div key={agent.key} className={`relative flex items-start gap-3 rounded-2xl border border-transparent ${compact ? "p-2.5" : "p-3.5"} ${status === "running" ? "border-sidebar-border bg-sidebar-accent" : ""}`}>
            {index < AGENT_TEAM.length - 1 && !compact && <span className="absolute left-[29px] top-12 h-4 w-px bg-sidebar-border" />}
            <span className={`grid shrink-0 place-items-center rounded-xl ${compact ? "size-8" : "size-9"} ${status === "running" ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-sidebar-accent text-sidebar-foreground"}`}>
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-sidebar-foreground">{agent.name} <span className="font-normal text-sidebar-foreground/55">· {agent.role}</span></p>
                {status === "running" && <LoaderCircle className="size-3.5 shrink-0 animate-spin text-sidebar-primary" />}
                {status === "completed" && <Check className="size-3.5 shrink-0 text-sidebar-primary" />}
                {status === "failed" && <X className="size-3.5 shrink-0 text-destructive" />}
                {status === "queued" && <Circle className="size-2.5 shrink-0 text-sidebar-foreground/35" />}
              </div>
              <p className={`mt-0.5 line-clamp-2 text-xs leading-5 text-sidebar-foreground/55 ${status === "running" ? "text-sidebar-foreground/75" : ""}`}>
                {run && run.status !== "queued" ? run.detail : agent.mission}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
