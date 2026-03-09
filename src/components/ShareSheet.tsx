import { useMemo, useState } from 'react';
import { Copy, Check, Share2, MoreHorizontal, MessageCircle, SendHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';
import ShareHelperSheet from '@/components/ShareHelperSheet';

interface ShareSheetProps {
  shareLink: string;
  title?: string;
  text?: string;
  /** Optional: open a "More…" experience (e.g. generated share card). */
  onMore?: () => void;
  /** Called when the user performs any share action (pill click, native share, etc.) */
  onShareAction?: () => void;
}

type HelperPlatform = 'wechat' | 'whatsapp' | 'imessage' | 'telegram';

type PillAction = HelperPlatform | 'copy' | 'more';

const ShareSheet = ({ shareLink, title, text, onMore, onShareAction }: ShareSheetProps) => {
  const [copied, setCopied] = useState(false);
  const [showWeChatOverlay, setShowWeChatOverlay] = useState(false);
  const [helperPlatform, setHelperPlatform] = useState<HelperPlatform | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();

  const resolvedTitle = title || t('share.title');
  const resolvedText = text || t('share.text');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 Link copied!' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return false;
    try {
      await navigator.share({ title: resolvedTitle, text: resolvedText, url: shareLink });
      return true;
    } catch {
      return false;
    }
  };

  const handlePillClick = async (action: PillAction) => {
    if (action === 'copy') {
      await handleCopy();
      onShareAction?.();
      return;
    }

    if (action === 'more') {
      if (onMore) {
        onMore();
        return;
      }
      await handleNativeShare();
      return;
    }

    if (action === 'wechat' && isWeChatBrowser()) {
      setShowWeChatOverlay(true);
      onShareAction?.();
      return;
    }

    setHelperPlatform(action);
    onShareAction?.();
  };

  const pills = useMemo(
    () =>
      [
        { label: 'WeChat', action: 'wechat' as const, Icon: MessageCircle },
        { label: 'WhatsApp', action: 'whatsapp' as const, Icon: SendHorizontal },
        { label: 'Telegram', action: 'telegram' as const, Icon: SendHorizontal },
        { label: 'iMessage', action: 'imessage' as const, Icon: MessageCircle },
        { label: t('share.copy_link') || 'Copy Link', action: 'copy' as const, Icon: Copy },
        { label: t('share.more') || 'More…', action: 'more' as const, Icon: MoreHorizontal },
      ],
    [t],
  );

  return (
    <div className="space-y-4">
      <WeChatShareOverlay open={showWeChatOverlay} onClose={() => setShowWeChatOverlay(false)} />
      <ShareHelperSheet
        open={!!helperPlatform}
        onClose={() => setHelperPlatform(null)}
        platform={helperPlatform}
        shareLink={shareLink}
        shareText={resolvedText}
      />

      {/* Primary: Native share (when available) */}
      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <motion.button
          onClick={handleNativeShare}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-primary-foreground font-bold text-base btn-3d"
          style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
        >
          <Share2 className="w-5 h-5" />
          {t('share.share_button') || 'Share'}
        </motion.button>
      )}

      {/* Link row (secondary) */}
      <div className="flex gap-2">
        <input
          readOnly
          value={shareLink}
          className="flex-1 p-3 rounded-xl bg-secondary border-2 border-border text-xs font-body truncate focus:outline-none"
        />
        <button
          onClick={() => { handleCopy(); onShareAction?.(); }}
          className="p-3 rounded-xl bg-secondary border-2 border-border hover:bg-accent transition-colors"
          aria-label={t('share.copy_link') || 'Copy link'}
        >
          {copied ? <Check className="w-5 h-5 text-primary" /> : <Copy className="w-5 h-5" />}
        </button>
      </div>

      {/* Platform pills + More */}
      <div className="grid grid-cols-2 gap-2">
        {pills.map((pill, i) => (
          <motion.button
            key={pill.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => handlePillClick(pill.action)}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-secondary border-2 border-border text-foreground text-sm font-bold hover:bg-accent transition-colors"
          >
            <pill.Icon className="w-4 h-4" />
            {pill.label}
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default ShareSheet;
