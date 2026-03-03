import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, ChevronRight, Gavel, Loader2, ArrowLeft } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { getAllCases } from '@/lib/api';

const CaseHistory = () => {
  const navigate = useNavigate();
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllCases().then((data) => {
      setCases(data);
      setLoading(false);
    });
  }, []);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'waiting': return { text: 'Waiting', color: 'text-whisker' };
      case 'ready': return { text: 'Ready', color: 'text-primary' };
      case 'judging': return { text: 'Judging...', color: 'text-accent' };
      case 'judged': return { text: 'Judged ✅', color: 'text-primary' };
      default: return { text: status, color: 'text-muted-foreground' };
    }
  };

  return (
    <div className="min-h-screen pb-20 bg-background">
      <div className="max-w-md mx-auto px-4 pt-6 pb-8">
        {/* Header */}
        <motion.div
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-secondary border-2 border-border btn-3d">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl font-extrabold">Past Cases</h1>
            <p className="text-xs text-muted-foreground font-body">Your verdict history</p>
          </div>
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : cases.length === 0 ? (
          <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-sm text-muted-foreground font-body mb-4">No cases yet! Start your first one.</p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-body font-extrabold text-sm btn-3d"
            >
              Start a Case
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {cases.map((c, i) => {
              const status = statusLabel(c.status);
              return (
                <motion.button
                  key={c.id}
                  onClick={() => navigate(c.status === 'judged' ? `/case/${c.share_token}/result` : `/case/${c.share_token}/side/a`)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="w-full p-4 rounded-2xl bg-secondary border-2 border-border text-left transition-all hover:border-primary active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Gavel className="w-4 h-4 text-primary" />
                      <span className="font-display text-sm font-bold">{c.side_a_name} vs {c.side_b_name}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>

                  {c.side_a_summary && (
                    <p className="text-xs font-body text-muted-foreground line-clamp-1 mb-1">
                      <span className="text-side-a font-bold">{c.side_a_name}:</span> {c.side_a_summary}
                    </p>
                  )}
                  {c.side_b_summary && (
                    <p className="text-xs font-body text-muted-foreground line-clamp-1 mb-2">
                      <span className="text-side-b font-bold">{c.side_b_name}:</span> {c.side_b_summary}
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
                    <div className="mt-2 h-3 rounded-full overflow-hidden bg-muted border-2 border-border flex">
                      <div className="h-full bg-side-a rounded-l-full" style={{ width: `${c.side_a_percentage}%` }} />
                      <div className="h-full bg-side-b rounded-r-full" style={{ width: `${c.side_b_percentage}%` }} />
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
