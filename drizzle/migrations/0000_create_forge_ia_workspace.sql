CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  brief TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ready',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.projects TO anon, authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public workspace projects" ON public.projects FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  instruction TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  summary TEXT NOT NULL DEFAULT '',
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE ON public.missions TO anon, authenticated;
GRANT ALL ON public.missions TO service_role;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public workspace missions" ON public.missions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE INDEX missions_project_created_idx ON public.missions (project_id, created_at DESC);

CREATE TABLE public.agent_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  agent_key TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  detail TEXT NOT NULL DEFAULT 'En attente',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE (mission_id, agent_key)
);
GRANT SELECT, INSERT, UPDATE ON public.agent_runs TO anon, authenticated;
GRANT ALL ON public.agent_runs TO service_role;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public workspace agent runs" ON public.agent_runs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE INDEX agent_runs_mission_position_idx ON public.agent_runs (mission_id, position);

CREATE TABLE public.versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  mission_id UUID REFERENCES public.missions(id) ON DELETE SET NULL,
  version_number INTEGER NOT NULL,
  html_content TEXT NOT NULL,
  css_content TEXT NOT NULL,
  js_content TEXT NOT NULL,
  sqlite_schema TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, version_number)
);
GRANT SELECT, INSERT, UPDATE ON public.versions TO anon, authenticated;
GRANT ALL ON public.versions TO service_role;
ALTER TABLE public.versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public workspace versions" ON public.versions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE INDEX versions_project_created_idx ON public.versions (project_id, created_at DESC);

CREATE TABLE public.app_databases (
  project_id UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  data_base64 TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.app_databases TO anon, authenticated;
GRANT ALL ON public.app_databases TO service_role;
ALTER TABLE public.app_databases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public app databases" ON public.app_databases FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);