
-- Cases table for storing quarrel cases
CREATE TABLE public.cases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  share_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(8), 'hex') UNIQUE,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'ready', 'judging', 'judged')),
  side_a_name TEXT DEFAULT 'Partner A',
  side_b_name TEXT DEFAULT 'Partner B',
  side_a_story TEXT,
  side_b_story TEXT,
  side_a_summary TEXT,
  side_b_summary TEXT,
  side_a_percentage INTEGER,
  side_b_percentage INTEGER,
  explanation TEXT,
  advice TEXT,
  theme TEXT DEFAULT 'ragdoll',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Feedback table
CREATE TABLE public.feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  suggestion TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Cases are public (accessed via share token, no auth needed)
CREATE POLICY "Anyone can view cases" ON public.cases FOR SELECT USING (true);
CREATE POLICY "Anyone can create cases" ON public.cases FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update cases" ON public.cases FOR UPDATE USING (true);

-- Feedback is public
CREATE POLICY "Anyone can view feedback" ON public.feedback FOR SELECT USING (true);
CREATE POLICY "Anyone can create feedback" ON public.feedback FOR INSERT WITH CHECK (true);

-- Enable realtime for cases
ALTER PUBLICATION supabase_realtime ADD TABLE public.cases;

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_cases_updated_at
BEFORE UPDATE ON public.cases
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
