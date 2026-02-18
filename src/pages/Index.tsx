import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gavel, Share2, ArrowRight } from 'lucide-react';
import JudgeCat from '@/components/JudgeCat';
import BottomNav from '@/components/BottomNav';
import { createCase } from '@/lib/api';
import catThinking from '@/assets/cat-thinking.jpg';

const Index = () => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreateCase = async () => {
    setLoading(true);
    try {
      const newCase = await createCase(name || 'Partner A');
      navigate(`/case/${newCase.share_token}/side/a`);
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--gradient-hero)' }}>
      <div className="max-w-md mx-auto px-4 pt-12 pb-8">
        {/* Hero */}
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center">
            <JudgeCat size="lg" />
          </div>
          <h1 className="text-3xl font-display text-foreground leading-tight">
            Judge Whiskers
          </h1>
          <p className="text-muted-foreground font-body text-sm leading-relaxed max-w-xs mx-auto">
            The fluffiest, fairest judge for couple's quarrels. 
            Each partner shares their side, and Judge Whiskers delivers the verdict! 🐾
          </p>
        </motion.div>

        {/* How it works */}
        <motion.div
          className="mt-8 space-y-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-lg font-display text-center">How it works</h2>
          <div className="space-y-2">
            {[
              { step: '1', text: 'Start a case and write your side of the story', icon: '✍️' },
              { step: '2', text: 'Share the link with your partner', icon: '🔗' },
              { step: '3', text: 'Judge Whiskers delivers the purrfect verdict!', icon: '⚖️' },
            ].map(({ step, text, icon }) => (
              <div key={step} className="flex items-center gap-3 p-3 rounded-xl bg-card/60 border border-border">
                <span className="text-xl">{icon}</span>
                <p className="text-sm font-body text-foreground">{text}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Start form */}
        <motion.div
          className="mt-8 p-5 rounded-2xl fur-shadow"
          style={{ background: 'var(--gradient-card)' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <img src={catThinking} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-secondary" />
            <div>
              <h3 className="font-display text-base">Start a New Case</h3>
              <p className="text-xs text-muted-foreground font-body">Enter your name to begin</p>
            </div>
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name..."
            className="w-full p-3 rounded-xl bg-background border border-input text-sm font-body focus:outline-none focus:ring-2 focus:ring-ring mb-3"
          />
          <button
            onClick={handleCreateCase}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-primary-foreground font-body font-bold text-sm transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--gradient-primary)' }}
          >
            <Gavel className="w-4 h-4" />
            {loading ? 'Creating case...' : 'Open a Case'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>

        {/* Join section */}
        <motion.div
          className="mt-4 p-4 rounded-2xl border border-border bg-card/40 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            <Share2 className="w-4 h-4 text-muted-foreground" />
            <p className="text-xs text-muted-foreground font-body">Got a link from your partner?</p>
          </div>
          <p className="text-xs text-muted-foreground font-body">Just open it and write your side!</p>
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Index;
