import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { getCaseByToken } from '@/lib/api';
import { getJudgeAvatar } from '@/lib/judgeAvatars';
import { normalizePercents } from '@/lib/utils';
import PercentageBar from '@/components/PercentageBar';
import SEO from '@/components/SEO';

const SharePage = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    getCaseByToken(token).then((data) => {
      setCaseData(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFFBF5' }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#FF416C' }} />
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6" style={{ background: '#FFFBF5' }}>
        <h1 className="text-2xl font-black" style={{ fontFamily: 'Nunito', color: '#2C1810' }}>Case not found</h1>
        <p className="text-sm" style={{ color: '#999' }}>This verdict may have been removed or the link is incorrect.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-3 rounded-2xl font-bold text-white text-sm"
          style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
        >
          Go to Verdikt
        </button>
      </div>
    );
  }

  const isJudged = caseData.status === 'judged';
  const [normA, normB] = normalizePercents(caseData.side_a_percentage || 0, caseData.side_b_percentage || 0);
  const isTie = normA === normB;
  const sideAWins = normA >= normB;
  const winnerName = isTie ? null : (sideAWins ? caseData.side_a_name : caseData.side_b_name);
  const judge = getJudgeAvatar(caseData.judge_id || 'default');

  const extractFirstSentence = (raw?: string | null): string => {
    if (!raw) return '';
    const plain = raw.replace(/^[-*#]+\s*/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();
    const match = plain.match(/^[^.!?。！？]+[.!?。！？]/);
    return match ? match[0] : plain.slice(0, 120) + (plain.length > 120 ? '…' : '');
  };

  const headline = !isJudged
    ? "The verdict hasn't landed yet."
    : isTie
    ? "It's a tie. Neither side won."
    : `${winnerName} wins.`;

  const summary = extractFirstSentence(caseData.explanation);
  const seoTitle = isJudged
    ? `${headline} — Verdikt`
    : "You've been summoned — Verdikt";
  const seoDesc = summary || (caseData.topic ? `Re: ${caseData.topic}` : 'See the full verdict on Verdikt.');

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-12" style={{ background: '#FFFBF5' }}>
      <SEO title={seoTitle} description={seoDesc} />

      <motion.div
        className="w-full max-w-sm space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Judge avatar */}
        <div className="flex flex-col items-center gap-2">
          <img
            src={judge.src}
            alt={judge.name}
            className="w-20 h-20 rounded-full"
            style={{ border: '3px solid #FFE8D6' }}
          />
          <span className="text-xs font-semibold" style={{ color: '#CCBBAA', fontFamily: 'Nunito' }}>
            Judge {judge.name}
          </span>
        </div>

        {/* Topic */}
        {caseData.topic && (
          <p className="text-center text-xs font-bold tracking-wide" style={{ color: '#CCBBAA', fontFamily: 'Nunito' }}>
            RE: {caseData.topic.toUpperCase()}
          </p>
        )}

        {/* Headline */}
        <h1 className="text-center text-3xl font-black" style={{ fontFamily: 'Nunito', color: '#2C1810' }}>
          {headline}
        </h1>

        {/* Score */}
        {isJudged && (
          <div className="px-2">
            <PercentageBar
              sideAPercent={normA}
              sideBPercent={normB}
              sideAName={caseData.side_a_name || 'A'}
              sideBName={caseData.side_b_name || 'B'}
            />
          </div>
        )}

        {/* Summary */}
        {summary && (
          <div
            className="rounded-2xl p-5"
            style={{ background: 'rgba(255,255,255,0.65)', border: '1px solid #F0E8DC' }}
          >
            <p className="text-sm leading-relaxed" style={{ color: '#555', fontFamily: 'Nunito' }}>
              "{summary}"
            </p>
          </div>
        )}

        {/* CTA */}
        <button
          onClick={() => navigate(`/case/${token}/result`)}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-white text-base"
          style={{
            background: 'linear-gradient(135deg, #FF416C, #FF6B35)',
            fontFamily: 'Nunito',
            boxShadow: '0 6px 24px rgba(255,65,108,0.3)',
          }}
        >
          See the Full Verdict <ArrowRight className="w-5 h-5" />
        </button>

        {/* Branding */}
        <p className="text-center text-xs font-bold" style={{ color: '#DDCCBB', fontFamily: 'Nunito' }}>
          verdikt.app
        </p>
      </motion.div>
    </div>
  );
};

export default SharePage;
