import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Share2, Loader2, Lock } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { checkPremiumStatus } from '@/lib/premium';
import SEO from '@/components/SEO';

const MonthlyReport = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    if (authLoading || !user) {
      setLoading(false);
      return;
    }

    const load = async () => {
      const premium = await checkPremiumStatus(user.id);
      setIsPremium(premium);

      // Get current month's report or generate stats
      const now = new Date();
      const reportMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

      const { data: existingReport } = await supabase
        .from('monthly_reports')
        .select('*')
        .eq('user_id', user.id)
        .eq('report_month', reportMonth)
        .single();

      if (existingReport) {
        setReport(existingReport);
      } else {
        // Generate from cases data
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

        const { data: cases } = await supabase
          .from('cases')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'judged')
          .gte('created_at', lastMonth.toISOString())
          .lte('created_at', lastMonthEnd.toISOString());

        if (cases && cases.length > 0) {
          const sideAWins = cases.filter(c => (c.side_a_percentage || 0) >= 50).length;
          const sideBWins = cases.length - sideAWins;
          const winnerName = sideAWins >= sideBWins ? 'Side A' : 'Side B';
          const winnerPct = Math.round((Math.max(sideAWins, sideBWins) / cases.length) * 100);

          // Find most argued topic
          const topicCounts: Record<string, number> = {};
          cases.forEach(c => {
            const topic = c.topic || c.mode;
            topicCounts[topic] = (topicCounts[topic] || 0) + 1;
          });
          const topTopic = Object.entries(topicCounts).sort(([, a], [, b]) => b - a)[0]?.[0] || 'general';

          const observations = [
            `${cases.length} verdicts and still going. The judge is impressed.`,
            `Most couples quit by now. You two are built different.`,
            `At this rate, the cat judge might need a vacation.`,
            `${topTopic} again? Some things never change.`,
            `The judge notes your commitment to being right.`,
          ];
          const observation = observations[Math.floor(Math.random() * observations.length)];

          const generatedReport = {
            total_verdicts: cases.length,
            winner_name: winnerName,
            winner_percentage: winnerPct,
            top_topic: topTopic,
            observation,
          };
          setReport(generatedReport);
        }
      }
      setLoading(false);
    };

    load();
  }, [user, authLoading]);

  const monthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen pb-20 bg-background">
      <SEO title="Verdikt Report – Argument Insights" description="Get a clear breakdown of both sides of an argument, with AI-generated insights, perspective, and next steps." path="/report" />
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div className="flex items-center gap-3 mb-6" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => navigate('/history')} className="p-2 rounded-xl bg-card border border-border" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="font-display text-xl font-extrabold text-foreground">Report Card</h1>
            <p className="text-xs text-muted-foreground font-body">{monthName}</p>
          </div>
        </motion.div>

        {!user && !authLoading ? (
          <div className="text-center py-16">
            <p className="text-sm text-muted-foreground">Log in to see your report card.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !isPremium ? (
          <motion.div className="text-center py-12 space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Lock className="w-10 h-10 mx-auto text-primary" />
            <p className="text-lg font-display font-extrabold text-foreground">Premium Feature</p>
            <p className="text-sm text-muted-foreground font-body">Unlock monthly report cards to see your relationship stats.</p>
            <button
              className="px-8 py-3 rounded-full text-primary-foreground font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, hsl(var(--side-a)), hsl(var(--accent)))' }}
            >
              🔓 Unlock Premium — $4.99/mo
            </button>
          </motion.div>
        ) : !report ? (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm text-muted-foreground font-body">No verdicts last month. Start arguing!</p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl p-6 space-y-6"
            style={{
              background: 'linear-gradient(145deg, hsl(var(--card)), hsl(var(--side-a-light)))',
              border: '2px solid hsl(var(--border))',
              boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
            }}
          >
            {/* Report header */}
            <div className="text-center">
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-1">Monthly Report Card</p>
              <p className="text-3xl font-display font-black text-foreground">{report.total_verdicts}</p>
              <p className="text-sm text-muted-foreground">verdicts this month</p>
            </div>

            {/* Winner */}
            <div className="text-center py-4 rounded-xl" style={{ background: 'hsl(var(--card))' }}>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Won More</p>
              <p className="text-xl font-display font-black text-primary">{report.winner_name}</p>
              <p className="text-2xl font-display font-black text-foreground">{report.winner_percentage}%</p>
            </div>

            {/* Top topic */}
            <div className="text-center py-3 rounded-xl" style={{ background: 'hsl(var(--card))' }}>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Most Argued About</p>
              <p className="text-base font-display font-bold text-foreground">{report.top_topic}</p>
            </div>

            {/* Observation */}
            <div className="text-center pt-2">
              <p className="text-sm font-body italic text-muted-foreground">"{report.observation}"</p>
            </div>

            {/* Share button */}
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: 'Verdikt Report Card', text: `${report.total_verdicts} verdicts this month! ${report.observation}` });
                }
              }}
              className="w-full py-3 rounded-full border-2 border-border text-foreground font-bold text-sm flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" /> Share Report Card
            </button>
          </motion.div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default MonthlyReport;
