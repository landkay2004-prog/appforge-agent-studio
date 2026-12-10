import type { VersionDTO } from "./forge-types";

const RUNTIME_SCRIPT = String.raw`
(() => {
  let database = null;
  let saveTimer = null;
  const initialData = "__FORGE_DATABASE__";
  const parentWindow = window.parent;

  function bytesToBase64(bytes) {
    let binary = "";
    const chunkSize = 8192;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToBytes(value) {
    if (!value) return null;
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  function reportError(message) {
    parentWindow.postMessage({ source: "forge-runtime", type: "runtime-error", message: String(message) }, "*");
  }

  window.forgeReady = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.js";
    script.onload = () => {
      window.initSqlJs({ locateFile: (file) => "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/" + file })
        .then((SQL) => {
          const saved = base64ToBytes(initialData);
          database = saved ? new SQL.Database(saved) : new SQL.Database();

          const save = () => {
            clearTimeout(saveTimer);
            saveTimer = setTimeout(() => {
              try {
                parentWindow.postMessage({
                  source: "forge-runtime",
                  type: "database-save",
                  data: bytesToBase64(database.export())
                }, "*");
              } catch (error) {
                reportError(error);
              }
            }, 350);
          };

          const api = {
            exec(sql, params) { const result = database.exec(sql, params); save(); return result; },
            run(sql, params) { const result = database.run(sql, params); save(); return result; },
            all(sql, params) {
              const statement = database.prepare(sql);
              try {
                if (params) statement.bind(params);
                const rows = [];
                while (statement.step()) rows.push(statement.getAsObject());
                return rows;
              } finally { statement.free(); }
            },
            get(sql, params) { return this.all(sql, params)[0] || null; },
            save,
            export() { return database.export(); }
          };
          window.forgeDB = api;
          resolve(api);
        })
        .catch(reject);
    };
    script.onerror = () => reject(new Error("Impossible de charger le moteur SQLite."));
    document.head.appendChild(script);
  }).catch((error) => {
    reportError(error);
    throw error;
  });
})();
`;

function protectScript(value: string): string {
  return value.replace(/<\/script/gi, "<\\/script");
}

function protectStyle(value: string): string {
  return value.replace(/<\/style/gi, "<\\/style");
}

export function buildAppDocument(
  version: Pick<VersionDTO, "html_content" | "css_content" | "js_content">,
  databaseBase64 = "",
  title = "Application Forge IA",
): string {
  const runtime = protectScript(RUNTIME_SCRIPT.replace("__FORGE_DATABASE__", databaseBase64));
  const javascript = protectScript(version.js_content);
  const css = protectStyle(version.css_content);
  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;");

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src data: https:; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline' https:; img-src data: https:; connect-src https:; font-src data: https:; worker-src blob:" />
  <title>${safeTitle}</title>
  <style>${css}</style>
</head>
<body>
${version.html_content}
<script>${runtime}</script>
<script>${javascript}</script>
</body>
</html>`;
}

export function downloadApp(version: VersionDTO, databaseBase64: string, projectName: string): void {
  const documentContent = buildAppDocument(version, databaseBase64, projectName);
  const blob = new Blob([documentContent], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${projectName.toLowerCase().replace(/[^a-z0-9]+/gi, "-") || "application"}.html`;
  anchor.click();
  URL.revokeObjectURL(url);
}
