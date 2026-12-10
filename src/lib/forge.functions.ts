import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const missionInput = z.object({
  projectId: z.string().uuid().optional(),
  projectName: z.string().trim().max(80).optional(),
  instruction: z.string().trim().min(8, "Décris ta mission en quelques mots.").max(6000),
});

export const listProjects = createServerFn({ method: "GET" }).handler(async () => {
  const { listProjectRecords } = await import("./forge.server");
  return listProjectRecords();
});

export const getProject = createServerFn({ method: "GET" })
  .inputValidator(z.object({ projectId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { getProjectRecord } = await import("./forge.server");
    return getProjectRecord(data.projectId);
  });

export const getPublicApp = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data }) => {
    const { getPublicAppRecord } = await import("./forge.server");
    return getPublicAppRecord(data.slug);
  });

export const createMission = createServerFn({ method: "POST" })
  .inputValidator(missionInput)
  .handler(async ({ data }) => {
    const { createMissionRecord } = await import("./forge.server");
    return createMissionRecord(data);
  });

export const executeMission = createServerFn({ method: "POST" })
  .inputValidator(z.object({ missionId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { executeMissionRecord } = await import("./forge.server");
    return executeMissionRecord(data.missionId);
  });

export const saveProjectDatabase = createServerFn({ method: "POST" })
  .inputValidator(z.object({ projectId: z.string().uuid(), dataBase64: z.string().max(3_000_000) }))
  .handler(async ({ data }) => {
    const { saveDatabaseRecord } = await import("./forge.server");
    return saveDatabaseRecord(data.projectId, data.dataBase64);
  });
