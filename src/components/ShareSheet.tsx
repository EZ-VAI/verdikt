import { useState } from 'react';
import { Copy, Check, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface ShareSheetProps {
  shareLink: string;
  title?: string;
  text?: string;
}

const ShareSheet = ({ shareLink, title, text }: ShareSheetProps) => {
  const [copied, setCopied] = useState(false);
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

  const encodedUrl = encodeURIComponent(shareLink);
  const encodedText = encodeURIComponent(resolvedText);
  const encodedTitle = encodeURIComponent(resolvedTitle);

  const socials = [
    { label: 'WhatsApp', emoji: '💬', href: `https://wa.me/?text=${encodedText}%20${encodedUrl}` },
    { label: 'iMessage', emoji: '💌', href: `sms:?&body=${encodedText}%20${encodedUrl}` },
    { label: 'X', emoji: '𝕏', href: `https://x.com/intent/tweet?text=${encodedText}&url=${encodedUrl}` },
    { label: 'Facebook', emoji: '📘', href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { label: 'Telegram', emoji: '✈️', href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}` },
    { label: 'WeChat', emoji: '💚', href: `weixin://dl/moments` },
    { label: 'Email', emoji: '📧', href: `mailto:?subject=${encodedTitle}&body=${encodedText}%20${encodedUrl}` },
  ];

  return (
    <div className="space-y-4">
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

      {/* Social share grid */}
      <div className="grid grid-cols-3 gap-2">
        {socials.map((s, i) => (
          <motion.a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1 p-3 rounded-xl bg-secondary border-2 border-border hover:border-primary transition-colors"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <span className="text-2xl">{s.emoji}</span>
            <span className="text-[11px] font-body font-semibold text-muted-foreground">{s.label}</span>
          </motion.a>
        ))}
      </div>

      {/* Native share button (mobile) */}
      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <button
          onClick={handleNativeShare}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm btn-3d"
        >
          <Share2 className="w-4 h-4" />
          {t('share.via')}
        </button>
      )}
    </div>
  );
};

export default ShareSheet;
