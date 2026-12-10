import { queryOptions } from "@tanstack/react-query";
import { getProject, getPublicApp, listProjects } from "./forge.functions";

export const projectsQueryOptions = queryOptions({
  queryKey: ["forge-projects"],
  queryFn: () => listProjects(),
});

export function projectQueryOptions(projectId: string) {
  return queryOptions({
    queryKey: ["forge-project", projectId],
    queryFn: () => getProject({ data: { projectId } }),
    refetchInterval: 2500,
  });
}

export function publicAppQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["forge-public-app", slug],
    queryFn: () => getPublicApp({ data: { slug } }),
    staleTime: 30_000,
  });
}
