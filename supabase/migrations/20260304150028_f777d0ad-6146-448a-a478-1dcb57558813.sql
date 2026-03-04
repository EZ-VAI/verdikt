
-- Case reactions (partner reactions on verdict cards)
CREATE TABLE public.case_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(case_id, user_id)
);
ALTER TABLE public.case_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view case reactions" ON public.case_reactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert reactions" ON public.case_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reactions" ON public.case_reactions FOR UPDATE USING (auth.uid() = user_id);

-- Usage tracking for free tier limits
CREATE TABLE public.usage_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  quick_settle_count INTEGER NOT NULL DEFAULT 0,
  real_talk_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, usage_date)
);
ALTER TABLE public.usage_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own usage" ON public.usage_tracking FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own usage" ON public.usage_tracking FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own usage" ON public.usage_tracking FOR UPDATE USING (auth.uid() = user_id);

-- Monthly reports
CREATE TABLE public.monthly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  report_month DATE NOT NULL,
  total_verdicts INTEGER NOT NULL DEFAULT 0,
  winner_name TEXT,
  winner_percentage INTEGER,
  top_topic TEXT,
  observation TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, report_month)
);
ALTER TABLE public.monthly_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own reports" ON public.monthly_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert reports" ON public.monthly_reports FOR INSERT WITH CHECK (true);

-- Add premium flag to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS premium_until TIMESTAMP WITH TIME ZONE;
