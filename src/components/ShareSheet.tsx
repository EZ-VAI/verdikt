import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import WeChatShareOverlay, { isWeChatBrowser } from '@/components/WeChatShareOverlay';

interface ShareSheetProps {
  shareLink: string;
  title?: string;
  text?: string;
}

const ShareSheet = ({ shareLink, title, text }: ShareSheetProps) => {
  const [copied, setCopied] = useState(false);
  const [showWeChatOverlay, setShowWeChatOverlay] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const resolvedTitle = title || t('share.title');
  const resolvedText = text || t('share.text');
  const encodedUrl = encodeURIComponent(shareLink);
  const encodedText = encodeURIComponent(resolvedText);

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

  const openWithFallback = (appUrl: string, fallbackUrl?: string) => {
    let switchedApp = false;

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') switchedApp = true;
    };

    document.addEventListener('visibilitychange', onVisibilityChange, { once: true });
    window.location.href = appUrl;

    if (fallbackUrl) {
      window.setTimeout(() => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (!switchedApp && document.visibilityState === 'visible') {
          window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
        }
      }, 900);
    }
  };

  const handleWeChat = async () => {
    if (isWeChatBrowser()) {
      setShowWeChatOverlay(true);
      return;
    }

    // WeChat doesn't support prefilled web share-to-friend payloads via public URL.
    // Best effort: open app, else native share, else copy.
    openWithFallback('weixin://dl/chat');
    const nativeShared = await handleNativeShare();
    if (!nativeShared) {
      await handleCopy();
      toast({ title: 'Open WeChat and paste the link' });
    }
  };

  const handleWhatsApp = () => {
    openWithFallback(
      `whatsapp://send?text=${encodedText}%20${encodedUrl}`,
      `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    );
  };

  const handleTelegram = () => {
    openWithFallback(
      `tg://msg_url?url=${encodedUrl}&text=${encodedText}`,
      `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    );
  };

  const handleIMessage = () => {
    openWithFallback(`sms:&body=${encodedText}%20${encodedUrl}`);
  };

  const pills = [
    {
      label: 'WeChat',
      bg: '#07C160',
      onClick: handleWeChat,
    },
    {
      label: 'WhatsApp',
      bg: '#25D366',
      onClick: handleWhatsApp,
    },
    {
      label: 'Telegram',
      bg: '#0088CC',
      onClick: handleTelegram,
    },
    {
      label: 'iMessage',
      bg: '#34C759',
      onClick: handleIMessage,
    },
  ];

  return (
    <div className="space-y-4">
      <WeChatShareOverlay open={showWeChatOverlay} onClose={() => setShowWeChatOverlay(false)} />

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
            onClick={pill.onClick}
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

