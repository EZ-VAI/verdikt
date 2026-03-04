import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, ChevronRight, Gavel, Loader2, ArrowLeft, LogIn } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { getAllCases } from '@/lib/api';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

const CaseHistory = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    getAllCases(user.id).then((data) => {
      setCases(data);
      setLoading(false);
    });
  }, [user, authLoading]);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'waiting': return { text: t('history.waiting'), color: 'text-muted-foreground' };
      case 'ready': return { text: t('history.ready'), color: 'text-side-a' };
      case 'judging': return { text: t('history.judging'), color: 'text-accent' };
      case 'judged': return { text: t('history.judged'), color: 'text-foreground' };
      default: return { text: status, color: 'text-muted-foreground' };
    }
  };

  // Not logged in
  if (!authLoading && !user) {
    return (
      <div className="min-h-screen pb-20" style={{ background: '#FFFBF5' }}>
        <div className="max-w-md mx-auto px-4 pt-6 pb-8">
          <motion.div className="flex items-center gap-3 mb-6" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-white border border-border" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="font-display text-xl font-extrabold text-foreground">{t('history.title')}</h1>
              <p className="text-xs text-muted-foreground font-body">{t('history.subtitle')}</p>
            </div>
          </motion.div>

          <motion.div className="text-center py-16 space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <LogIn className="w-10 h-10 mx-auto" style={{ color: '#FF416C' }} />
            <p className="text-sm text-muted-foreground font-body">{t('history.login_required')}</p>
            <button
              onClick={() => navigate('/auth')}
              className="px-8 py-3 rounded-full text-white font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            >
              {t('auth.login')}
            </button>
          </motion.div>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20" style={{ background: '#FFFBF5' }}>
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        <motion.div className="flex items-center gap-3 mb-6" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-white border border-border" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="font-display text-xl font-extrabold text-foreground">{t('history.title')}</h1>
            <p className="text-xs text-muted-foreground font-body">{t('history.subtitle')}</p>
          </div>
        </motion.div>

        {loading || authLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-side-a" />
          </div>
        ) : cases.length === 0 ? (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm text-muted-foreground font-body mb-4">{t('history.empty')}</p>
            <button onClick={() => navigate('/')} className="px-6 py-3 rounded-full text-white font-body font-extrabold text-sm" style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}>
              {t('history.start')}
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {cases.map((c, i) => {
              const status = statusLabel(c.status);
              return (
                <motion.button
                  key={c.id}
                  onClick={() => navigate(c.status === 'judged' ? `/case/${c.share_token}/result` : `/case/${c.share_token}/side/a`)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="w-full p-4 rounded-2xl bg-white text-left transition-all active:scale-[0.98]"
                  style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Gavel className="w-4 h-4 text-side-a" />
                      <span className="font-display text-sm font-bold text-foreground">{c.side_a_name} vs {c.side_b_name}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>

                  {c.invite_summary && (
                    <p className="text-xs font-body text-muted-foreground mb-2 italic">
                      Re: {c.invite_summary}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-body font-bold ${status.color}`}>{status.text}</span>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground font-body">
                      <Clock className="w-3 h-3" />
                      {new Date(c.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  {c.status === 'judged' && c.side_a_percentage != null && (
                    <div className="mt-3 flex gap-1 h-3 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-side-a" style={{ width: `${c.side_a_percentage}%` }} />
                      <div className="h-full rounded-full bg-side-b" style={{ width: `${c.side_b_percentage}%`, opacity: 0.25 }} />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default CaseHistory;
