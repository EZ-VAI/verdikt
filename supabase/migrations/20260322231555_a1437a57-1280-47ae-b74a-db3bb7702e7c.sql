CREATE TABLE public.api_call_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name text NOT NULL,
  mode text,
  model text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_api_call_logs_function_date ON public.api_call_logs (function_name, created_at DESC);

ALTER TABLE public.api_call_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can insert logs"
  ON public.api_call_logs FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view logs"
  ON public.api_call_logs FOR SELECT
  TO authenticated
  USING (true);