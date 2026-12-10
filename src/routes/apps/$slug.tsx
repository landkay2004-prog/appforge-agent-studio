import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { publicAppQueryOptions } from "@/lib/queries";
import { buildAppDocument } from "@/lib/app-runtime";
import { useAppRuntime } from "@/hooks/use-app-runtime";

export const Route = createFileRoute("/apps/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(publicAppQueryOptions(params.slug)),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.project.name ?? "Application Forge IA" },
      { name: "description", content: loaderData?.project.description ?? "Application créée et publiée avec Forge IA." },
      { property: "og:title", content: loaderData?.project.name ?? "Application Forge IA" },
      { property: "og:description", content: loaderData?.project.description ?? "Application créée et publiée avec Forge IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PublishedApp,
});

function PublishedApp() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(publicAppQueryOptions(slug));
  const iframeRef = useAppRuntime(data.project.id);
  const srcDoc = useMemo(
    () => buildAppDocument(data.version, data.databaseBase64, data.project.name),
    [data.version, data.databaseBase64, data.project.name],
  );

  return (
    <main className="fixed inset-0 bg-background">
      <iframe
        key={data.version.id}
        ref={iframeRef}
        srcDoc={srcDoc}
        title={data.project.name}
        className="size-full border-0"
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
      />
    </main>
  );
}
