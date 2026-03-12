-- Live sessions table
CREATE TABLE public.live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_a text NOT NULL DEFAULT 'Person A',
  name_b text NOT NULL DEFAULT 'Person B',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  user_id uuid
);

ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create live sessions" ON public.live_sessions FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can view live sessions" ON public.live_sessions FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can update live sessions" ON public.live_sessions FOR UPDATE TO public USING (true);

-- Transcript turns table
CREATE TABLE public.transcript_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  speaker text NOT NULL,
  speaker_source text NOT NULL DEFAULT 'manual',
  text text NOT NULL,
  is_final boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.transcript_turns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create transcript turns" ON public.transcript_turns FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can view transcript turns" ON public.transcript_turns FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can delete transcript turns" ON public.transcript_turns FOR DELETE TO public USING (true);