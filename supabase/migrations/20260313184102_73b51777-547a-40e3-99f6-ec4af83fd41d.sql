
CREATE TABLE public.user_onboarding_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  device_id text,
  primary_use_case text NOT NULL,
  desired_outcome text NOT NULL,
  preferred_input_mode text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_onboarding_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert onboarding prefs" ON public.user_onboarding_preferences FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can view onboarding prefs" ON public.user_onboarding_preferences FOR SELECT TO public USING (true);

ALTER TABLE public.cases ADD COLUMN relationship_type text;
ALTER TABLE public.cases ADD COLUMN session_goal text;
