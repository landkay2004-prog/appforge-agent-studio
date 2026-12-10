export type ProjectStatus = "building" | "ready" | "error";
export type MissionStatus = "queued" | "running" | "completed" | "failed";
export type AgentStatus = "queued" | "running" | "completed" | "failed";

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  brief: string;
  description: string;
  status: string;
  updated_at: string;
}

export interface VersionDTO {
  id: string;
  project_id: string;
  mission_id: string | null;
  version_number: number;
  html_content: string;
  css_content: string;
  js_content: string;
  sqlite_schema: string;
  summary: string;
  created_at: string;
}

export interface MissionDTO {
  id: string;
  project_id: string;
  instruction: string;
  status: string;
  summary: string;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface AgentRunDTO {
  id: string;
  mission_id: string;
  agent_key: string;
  agent_name: string;
  status: string;
  detail: string;
  position: number;
  completed_at: string | null;
}

export interface ProjectWorkspace {
  project: ProjectSummary;
  versions: VersionDTO[];
  missions: MissionDTO[];
  agents: AgentRunDTO[];
  databaseBase64: string;
}

export interface PublicApp {
  project: ProjectSummary;
  version: VersionDTO;
  databaseBase64: string;
}

export interface MissionCreation {
  projectId: string;
  missionId: string;
}
