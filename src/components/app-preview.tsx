import { useMemo, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import type { VersionDTO } from "@/lib/forge-types";
import { buildAppDocument } from "@/lib/app-runtime";
import { useAppRuntime } from "@/hooks/use-app-runtime";

interface AppPreviewProps {
  projectId: string;
  projectName: string;
  version: VersionDTO;
  databaseBase64: string;
}

export function AppPreview({ projectId, projectName, version, databaseBase64 }: AppPreviewProps) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const iframeRef = useAppRuntime(projectId);
  const srcDoc = useMemo(
    () => buildAppDocument(version, databaseBase64, projectName),
    [version, databaseBase64, projectName],
  );

  return (
    <div className="overflow-hidden rounded-2xl border bg-secondary/50 soft-shadow">
      <div className="flex h-12 items-center justify-between border-b bg-card px-4">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-accent" />
        </div>
        <div className="max-w-[45%] truncate rounded-md bg-secondary px-4 py-1 font-mono text-[10px] text-muted-foreground">
          {projectName.toLowerCase().replace(/\s+/g, "-")}.app
        </div>
        <div className="flex items-center rounded-lg bg-secondary p-0.5">
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            className={`rounded-md p-1.5 ${device === "desktop" ? "bg-card text-foreground lift-shadow" : "text-muted-foreground"}`}
            aria-label="Aperçu ordinateur"
            aria-pressed={device === "desktop"}
          >
            <Monitor className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            className={`rounded-md p-1.5 ${device === "mobile" ? "bg-card text-foreground lift-shadow" : "text-muted-foreground"}`}
            aria-label="Aperçu mobile"
            aria-pressed={device === "mobile"}
          >
            <Smartphone className="size-3.5" />
          </button>
        </div>
      </div>
      <div className="preview-scroll h-[62vh] min-h-[520px] overflow-auto p-0 sm:p-4">
        <iframe
          key={version.id}
          ref={iframeRef}
          srcDoc={srcDoc}
          title={`Aperçu de ${projectName}`}
          className={`mx-auto block h-full w-full border-0 bg-card transition-[width] duration-300 ${device === "mobile" ? "max-w-[390px] rounded-xl" : "max-w-full"}`}
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        />
      </div>
    </div>
  );
}
