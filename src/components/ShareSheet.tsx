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

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 Link copied!' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: resolvedTitle, text: resolvedText, url: shareLink });
      } catch {
        // user cancelled
      }
    }
  };

  const handleWeChat = () => {
    if (isWeChatBrowser()) {
      setShowWeChatOverlay(true);
    } else {
      // Outside WeChat, copy link and hint
      navigator.clipboard.writeText(shareLink);
      toast({ title: '🔗 Link copied! Paste in WeChat' });
    }
  };

  const encodedUrl = encodeURIComponent(shareLink);
  const encodedText = encodeURIComponent(resolvedText);

  const pills = [
    {
      label: 'WeChat',
      bg: '#07C160',
      onClick: handleWeChat,
    },
    {
      label: 'WhatsApp',
      bg: '#25D366',
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    },
    {
      label: 'Telegram',
      bg: '#0088CC',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      label: 'iMessage',
      bg: '#34C759',
      href: `sms:?&body=${encodedText}%20${encodedUrl}`,
    },
  ];

  return (
    <div className="space-y-4">
      <WeChatShareOverlay open={showWeChatOverlay} onClose={() => setShowWeChatOverlay(false)} />

      {/* Copy link row */}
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

      {/* Text pill buttons */}
      <div className="flex flex-wrap gap-2">
        {pills.map((pill, i) => (
          <motion.div
            key={pill.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            {pill.href ? (
              <a
                href={pill.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-5 py-2.5 rounded-full text-white text-sm font-bold transition-opacity hover:opacity-90"
                style={{ background: pill.bg }}
              >
                {pill.label}
              </a>
            ) : (
              <button
                onClick={pill.onClick}
                className="inline-block px-5 py-2.5 rounded-full text-white text-sm font-bold transition-opacity hover:opacity-90"
                style={{ background: pill.bg }}
              >
                {pill.label}
              </button>
            )}
          </motion.div>
        ))}

        {/* Copy Link pill */}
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

        {/* More pill (native share) */}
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
