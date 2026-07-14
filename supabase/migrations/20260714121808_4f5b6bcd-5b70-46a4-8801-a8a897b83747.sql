
CREATE TABLE IF NOT EXISTS public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  scope text NOT NULL,
  message text NOT NULL,
  details jsonb,
  url text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.error_logs TO authenticated, anon;
GRANT ALL ON public.error_logs TO service_role;
GRANT SELECT ON public.error_logs TO authenticated;

ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can insert error logs"
  ON public.error_logs FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "admin can read error logs"
  ON public.error_logs FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON public.error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_error_logs_scope ON public.error_logs(scope);
