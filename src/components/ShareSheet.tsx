import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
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

      <div className="flex gap-2">
        <input
          readOnly
          value={shareLink}
          className="flex-1 p-3 rounded-xl bg-secondary border-2 border-border text-sm font-body truncate focus:outline-none"
        />
        <button
          onClick={handleCopy}
          className="p-3 rounded-xl bg-primary text-primary-foreground btn-3d"
        >
          {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
        </button>
      </div>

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

        <motion.button
          onClick={handleCopy}
          className="px-5 py-2.5 rounded-full text-sm font-bold transition-opacity hover:opacity-90"
          style={{ background: '#999999', color: 'white' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: pills.length * 0.05 }}
        >
          {copied ? '✓ Copied' : 'Copy Link'}
        </motion.button>

        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <motion.button
            onClick={handleNativeShare}
            className="px-5 py-2.5 rounded-full text-white text-sm font-bold transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #FF416C, #FF6B35)' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: (pills.length + 1) * 0.05 }}
          >
            More…
          </motion.button>
        )}
      </div>
    </div>
  );
};

export default ShareSheet;
