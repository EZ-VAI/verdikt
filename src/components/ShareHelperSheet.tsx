import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

type Platform = 'wechat' | 'whatsapp' | 'imessage' | 'telegram';

interface ShareHelperSheetProps {
  open: boolean;
  onClose: () => void;
  platform: Platform | null;
  shareLink: string;
  shareText: string;
}

function detectOS(): 'ios' | 'android' | 'desktop' {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

const platformConfig: Record<Platform, {
  name: string;
  color: string;
  emoji: string;
  deepLink: (text: string, url: string) => string;
  webFallback?: (text: string, url: string) => string;
  storeUrl: { ios: string; android: string };
}> = {
  wechat: {
    name: 'WeChat',
    color: '#07C160',
    emoji: '💬',
    deepLink: () => 'weixin://dl/chat',
    storeUrl: {
      ios: 'https://apps.apple.com/app/wechat/id414478124',
      android: 'https://play.google.com/store/apps/details?id=com.tencent.mm',
    },
  },
  whatsapp: {
    name: 'WhatsApp',
    color: '#25D366',
    emoji: '📱',
    deepLink: (text, url) => `whatsapp://send?text=${encodeURIComponent(text + ' ' + url)}`,
    webFallback: (text, url) => `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
    storeUrl: {
      ios: 'https://apps.apple.com/app/whatsapp-messenger/id310633997',
      android: 'https://play.google.com/store/apps/details?id=com.whatsapp',
    },
  },
  imessage: {
    name: 'iMessage',
    color: '#34C759',
    emoji: '💬',
    deepLink: (text, url) => `sms:&body=${encodeURIComponent(text + ' ' + url)}`,
    storeUrl: {
      ios: '',
      android: '',
    },
  },
  telegram: {
    name: 'Telegram',
    color: '#0088CC',
    emoji: '✈️',
    deepLink: (text, url) => `tg://msg_url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    webFallback: (text, url) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    storeUrl: {
      ios: 'https://apps.apple.com/app/telegram-messenger/id686449807',
      android: 'https://play.google.com/store/apps/details?id=org.telegram.messenger',
    },
  },
};

const ShareHelperSheet = ({ open, onClose, platform, shareLink, shareText }: ShareHelperSheetProps) => {
  const [status, setStatus] = useState<'trying' | 'fallback'>('trying');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const os = detectOS();

  const config = platform ? platformConfig[platform] : null;

  // Attempt deep link on open — use a hidden iframe to avoid navigating away
  useEffect(() => {
    if (!open || !config || !platform) return;
    setStatus('trying');
    setCopied(false);

    const deepUrl = config.deepLink(shareText, shareLink);

    // Use an invisible iframe to attempt the deep link without leaving the page
    let iframe: HTMLIFrameElement | null = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    let switchedApp = false;
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') switchedApp = true;
    };
    document.addEventListener('visibilitychange', onVisChange);

    // For sms: and some schemes, iframe doesn't work — use window.open instead
    const usesWindowOpen = deepUrl.startsWith('sms:');
    if (usesWindowOpen) {
      window.open(deepUrl, '_self');
    } else {
      iframe.src = deepUrl;
    }

    const timer = setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisChange);
      if (iframe) {
        document.body.removeChild(iframe);
        iframe = null;
      }
      if (!switchedApp && document.visibilityState === 'visible') {
        setStatus('fallback');
      }
    }, 1500);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisChange);
      if (iframe && iframe.parentNode) {
        document.body.removeChild(iframe);
      }
    };
  }, [open, platform, shareLink, shareText, config]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({ title: '🔗 Link copied!' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWebFallback = () => {
    if (config?.webFallback) {
      window.open(config.webFallback(shareText, shareLink), '_blank', 'noopener,noreferrer');
    }
  };

  const handleGetApp = () => {
    if (!config) return;
    const url = os === 'ios' ? config.storeUrl.ios : config.storeUrl.android;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (!config || !platform) return null;

  const steps = platform === 'wechat'
    ? [
        { num: 1, text: 'Copy the link below' },
        { num: 2, text: 'Open WeChat' },
        { num: 3, text: 'Open chat with your partner' },
        { num: 4, text: 'Paste and send!' },
      ]
    : platform === 'imessage'
    ? [
        { num: 1, text: 'Your Messages app should open automatically' },
        { num: 2, text: 'Pick your partner\'s contact' },
        { num: 3, text: 'The link is pre-filled — just hit Send!' },
      ]
    : [
        { num: 1, text: `${config.name} should open automatically` },
        { num: 2, text: 'Pick your partner\'s chat' },
        { num: 3, text: 'The message is pre-filled — just hit Send!' },
      ];

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl px-5 pb-8 pt-4 max-h-[85vh] overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white text-sm font-bold"
              style={{ background: config.color }}
            >
              {config.emoji}
            </span>
            Share via {config.name}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Instructions for sharing your verdict link via {config.name}
          </SheetDescription>
        </SheetHeader>

        {/* Steps */}
        <div className="space-y-3 mb-5">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-start gap-3"
            >
              <span
                className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ background: config.color }}
              >
                {step.num}
              </span>
              <p className="text-sm text-foreground pt-0.5">{step.text}</p>
            </motion.div>
          ))}
        </div>

        {/* Copy link row */}
        <div className="flex gap-2 mb-4">
          <input
            readOnly
            value={shareLink}
            className="flex-1 p-3 rounded-xl bg-secondary border-2 border-border text-sm truncate focus:outline-none"
          />
          <button
            onClick={handleCopy}
            className="p-3 rounded-xl text-white font-bold transition-all"
            style={{ background: config.color }}
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          </button>
        </div>

        {/* Fallback state */}
        {status === 'fallback' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-muted p-4 space-y-3"
          >
            <p className="text-sm text-muted-foreground">
              {config.name} didn't open? Try these options:
            </p>

            <div className="flex flex-wrap gap-2">
              {config.webFallback && (
                <button
                  onClick={handleWebFallback}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-sm font-bold"
                  style={{ background: config.color }}
                >
                  <ExternalLink className="w-4 h-4" />
                  Open {config.name} Web
                </button>
              )}

              {(os === 'ios' || os === 'android') && config.storeUrl[os] && (
                <button
                  onClick={handleGetApp}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-foreground text-sm font-bold border border-border"
                >
                  Get {config.name}
                </button>
              )}

              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-foreground text-sm font-bold border border-border"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </motion.div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default ShareHelperSheet;
