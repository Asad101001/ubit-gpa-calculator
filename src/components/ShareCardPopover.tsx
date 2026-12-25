import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, ExternalLink, MessageCircle, Send, Share2, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  copyToClipboard,
  shareLinkedIn,
  shareNative,
  shareTelegram,
  shareTwitter,
  shareWhatsApp,
} from '../lib/shareUtils';

interface ShareCardPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

const PORTAL_URL = 'https://ubit-results-28.vercel.app';

export const ShareCardPopover = ({ isOpen, onClose }: ShareCardPopoverProps) => {
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [isOpen, onClose]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(PORTAL_URL);
    if (ok) {
      setCopied(true);
      toast.success('Link copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Could not copy link');
    }
  };

  const handleNative = async () => {
    const shared = await shareNative();
    if (shared) onClose();
    else await handleCopy();
  };

  const payload = {
    title: 'UBIT GPA Calculator & Results Hub',
    text: 'Unofficial BSCS 2024–28 portal for live Sem 1–4 results, GPA calculation, target advisor & PDF transcripts.',
    url: PORTAL_URL,
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-label="Share UBIT Portal"
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.97 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] max-w-xs sm:w-80 bg-white border-2 border-black rounded-2xl shadow-[5px_5px_0px_0px_#000] z-[120] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-black text-white border-b-2 border-black">
            <span className="text-xs font-black uppercase tracking-wider text-[#E6B400] flex items-center gap-1.5">
              <Share2 size={13} strokeWidth={2.5} aria-hidden="true" />
              Share Portal
            </span>
            <button
              onClick={onClose}
              aria-label="Close share menu"
              className="p-1 rounded-md hover:bg-white/15 transition-colors"
            >
              <X size={14} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Live Preview Card */}
            <div className="rounded-xl border-2 border-black bg-[#fcfaf6] p-3 shadow-[2.5px_2.5px_0px_0px_#000]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/ubit_logo.webp"
                  alt="UBIT Logo"
                  width="36"
                  height="36"
                  className="w-9 h-9 rounded-lg border-2 border-black object-cover shrink-0 bg-white"
                />
                <div className="min-w-0">
                  <div className="text-xs font-black text-black leading-tight truncate">
                    UBIT GPA Calculator
                  </div>
                  <div className="text-[11px] font-bold text-[#801618] leading-tight truncate">
                    BSCS 2024–28 · Unofficial Hub
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11px] font-medium text-gray-700 leading-snug">
                Sem 1–4 class results, exact UOK GPA scale, target advisor &amp; single-page PDF transcripts.
              </p>
              <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-black font-mono text-[11px] font-bold text-black">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                ubit-results-28.vercel.app
              </div>
            </div>

            {/* Primary Copy Row */}
            <button
              onClick={handleCopy}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 border-black font-black text-xs shadow-[2.5px_2.5px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all ${
                copied ? 'bg-emerald-500 text-white' : 'bg-[#801618] hover:bg-[#9b1b1e] text-white'
              }`}
            >
              {copied ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Copy size={14} strokeWidth={2.5} aria-hidden="true" />}
              {copied ? 'Link Copied!' : 'Copy Portal Link'}
            </button>

            {/* Social Share Grid */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => shareWhatsApp(payload)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border-2 border-black bg-[#E6B400] hover:bg-[#f0c000] text-black font-black text-[11px] shadow-[2px_2px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
              >
                <MessageCircle size={13} strokeWidth={2.5} aria-hidden="true" />
                WhatsApp
              </button>
              <button
                onClick={() => shareTelegram(payload)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border-2 border-black bg-white hover:bg-gray-100 text-black font-black text-[11px] shadow-[2px_2px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
              >
                <Send size={13} strokeWidth={2.5} aria-hidden="true" />
                Telegram
              </button>
              <button
                onClick={() => shareTwitter(payload)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border-2 border-black bg-white hover:bg-gray-100 text-black font-black text-[11px] shadow-[2px_2px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
              >
                <ExternalLink size={12} strokeWidth={2.5} aria-hidden="true" />
                Post on X
              </button>
              <button
                onClick={() => shareLinkedIn(payload)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border-2 border-black bg-white hover:bg-gray-100 text-black font-black text-[11px] shadow-[2px_2px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
              >
                <ExternalLink size={12} strokeWidth={2.5} aria-hidden="true" />
                LinkedIn
              </button>
            </div>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                onClick={handleNative}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/40 hover:border-black bg-gray-50 hover:bg-gray-100 text-black font-bold text-[11px] transition-colors"
              >
                <Share2 size={12} strokeWidth={2.5} aria-hidden="true" />
                More share options…
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
