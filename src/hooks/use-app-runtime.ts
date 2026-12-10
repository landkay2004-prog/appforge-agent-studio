import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveProjectDatabase } from "@/lib/forge.functions";

export function useAppRuntime(projectId: string) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const persistDatabase = useServerFn(saveProjectDatabase);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (!event.data || typeof event.data !== "object") return;
      const message = event.data as { source?: unknown; type?: unknown; data?: unknown; message?: unknown };
      if (message.source !== "forge-runtime") return;
      if (message.type === "database-save" && typeof message.data === "string") {
        void persistDatabase({ data: { projectId, dataBase64: message.data } }).catch(() => {
          toast.error("La base SQLite n’a pas pu être sauvegardée.");
        });
      }
      if (message.type === "runtime-error") {
        toast.error("L’application a rencontré une erreur SQLite. Recharge l’aperçu.");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [persistDatabase, projectId]);

  return iframeRef;
}
