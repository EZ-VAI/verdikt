import { useState } from 'react';
import { Copy, Check, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';
import ShareHelperSheet from '@/components/ShareHelperSheet';

interface ShareSheetProps {
  shareLink: string;
  title?: string;
  text?: string;
}

type HelperPlatform = 'wechat' | 'whatsapp' | 'imessage' | 'telegram';

const ShareSheet = ({ shareLink, title, text }: ShareSheetProps) => {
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

  const handlePlatformClick = (platform: HelperPlatform) => {
    if (platform === 'wechat' && isWeChatBrowser()) {
      setShowWeChatOverlay(true);
      return;
    }
    setHelperPlatform(platform);
  };

  const pills = [
    { label: 'WeChat', bg: '#07C160', platform: 'wechat' as HelperPlatform },
    { label: 'WhatsApp', bg: '#25D366', platform: 'whatsapp' as HelperPlatform },
    { label: 'Telegram', bg: '#0088CC', platform: 'telegram' as HelperPlatform },
    { label: 'iMessage', bg: '#34C759', platform: 'imessage' as HelperPlatform },
  ];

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

      {/* Primary: Share button */}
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

      {/* Platform pills */}
      <div className="flex flex-wrap gap-2">
        {pills.map((pill, i) => (
          <motion.button
            key={pill.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => handlePlatformClick(pill.platform)}
            className="inline-block px-5 py-2.5 rounded-full text-white text-sm font-bold transition-opacity hover:opacity-90"
            style={{ background: pill.bg }}
          >
            {pill.label}
          </motion.button>
        ))}
      </div>

      {/* Secondary: Copy link */}
      <div className="flex gap-2">
        <input
          readOnly
          value={shareLink}
          className="flex-1 p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body truncate focus:outline-none"
        />
        <button
          onClick={handleCopy}
          className="p-3 rounded-xl bg-muted text-muted-foreground hover:bg-accent transition-colors"
        >
          {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default ShareSheet;
