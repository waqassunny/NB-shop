import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  FileSpreadsheet,
  Sparkles,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import type { PromoPopupConfig, PromoTheme, StorePage } from '../types/books';

interface OffersPopupModalProps {
  open: boolean;
  config: PromoPopupConfig | null;
  onClose: () => void;
  onExploreDeal: (targetPage: Exclude<StorePage, 'admin'>) => void;
  onOpenBulkQuote: () => void;
}

interface PromoPopupCardProps {
  config: PromoPopupConfig;
  isPreview?: boolean;
  onClose?: () => void;
  onExploreDeal?: (targetPage: Exclude<StorePage, 'admin'>) => void;
  onOpenBulkQuote?: () => void;
}

const THEME_MAP: Record<
  PromoTheme,
  {
    headerBg: string;
    badgeBg: string;
    ctaBg: string;
    chipBorder: string;
    chipBg: string;
    chipText: string;
    iconBg: string;
  }
> = {
  royal: {
    headerBg: 'bg-gradient-to-br from-[#0B1F44] via-[#1545B5] to-[#1D4ED8]',
    badgeBg: 'bg-gold-400 text-ink-950',
    ctaBg: 'bg-royal-700 hover:bg-royal-800 text-white shadow-royal-700/25',
    chipBorder: 'border-royal-200',
    chipBg: 'bg-royal-50',
    chipText: 'text-royal-800',
    iconBg: 'bg-white/15 text-gold-300',
  },
  emerald: {
    headerBg: 'bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#059669]',
    badgeBg: 'bg-amber-300 text-emerald-950',
    ctaBg: 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-700/25',
    chipBorder: 'border-emerald-200',
    chipBg: 'bg-emerald-50',
    chipText: 'text-emerald-800',
    iconBg: 'bg-white/15 text-emerald-200',
  },
  gold: {
    headerBg: 'bg-gradient-to-br from-[#78350F] via-[#B45309] to-[#D97706]',
    badgeBg: 'bg-white text-amber-900',
    ctaBg: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/25',
    chipBorder: 'border-amber-200',
    chipBg: 'bg-amber-50',
    chipText: 'text-amber-900',
    iconBg: 'bg-white/15 text-amber-200',
  },
  crimson: {
    headerBg: 'bg-gradient-to-br from-[#881337] via-[#BE123C] to-[#E11D48]',
    badgeBg: 'bg-gold-400 text-rose-950',
    ctaBg: 'bg-rose-700 hover:bg-rose-800 text-white shadow-rose-700/25',
    chipBorder: 'border-rose-200',
    chipBg: 'bg-rose-50',
    chipText: 'text-rose-800',
    iconBg: 'bg-white/15 text-rose-100',
  },
};

export function PromoPopupCard({
  config,
  isPreview = false,
  onClose,
  onExploreDeal,
  onOpenBulkQuote,
}: PromoPopupCardProps) {
  const [copied, setCopied] = useState(false);
  const theme = THEME_MAP[config.accentTheme] ?? THEME_MAP.royal;

  const handleCopyCode = async () => {
    if (!config.discountCode) return;
    try {
      await navigator.clipboard.writeText(config.discountCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="relative w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80">
      {/* Top Banner Header */}
      <div className={`${theme.headerBg} text-white px-6 pt-6 pb-7 relative overflow-hidden`}>
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10 blur-xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -left-12 -bottom-12 w-36 h-36 rounded-full bg-gold-400/20 blur-xl pointer-events-none"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider shadow-sm ${theme.badgeBg}`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{config.badgeText || 'SPECIAL OFFER'}</span>
            </span>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close offers popup"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="relative mt-4 flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-white/15 ${theme.iconBg}`}
          >
            <Tag className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
              Naimal Book Shop · Exclusive Deal
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-snug text-white">
              {config.title || 'Special Bookstore Offer'}
            </h2>
          </div>
        </div>
      </div>

      {/* Optional Flyer / Cover Image */}
      {config.imageUrl &&
        (config.imageUrl.startsWith('/assets/') ||
          config.imageUrl.startsWith('/api/catalog/uploads/') ||
          config.imageUrl.startsWith('https://')) && (
          <div className="bg-slate-100 border-b border-slate-200 max-h-52 overflow-hidden flex items-center justify-center">
            <img
              src={config.imageUrl}
              alt={config.title || 'Promotional Offer'}
              decoding="async"
              className="w-full h-48 object-cover"
            />
          </div>
        )}

      {/* Body Content */}
      <div className="p-6 space-y-5">
        {config.subtitle && (
          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">{config.subtitle}</p>
        )}

        {/* Promo / Offer Code Strip */}
        {config.discountCode && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-dashed ${theme.chipBorder} ${theme.chipBg}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Truck className={`w-4 h-4 shrink-0 ${theme.chipText}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Offer Highlight / Code
                </p>
                <p className={`font-mono text-sm font-extrabold truncate ${theme.chipText}`}>
                  {config.discountCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              disabled={isPreview && !config.discountCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 shadow-xs cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onExploreDeal?.(config.targetPage)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold shadow-lg transition-all cursor-pointer ${theme.ctaBg}`}
          >
            <span>{config.ctaLabel || 'Explore Offers & Deals'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenBulkQuote}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-600" />
            <span>Bulk Quote</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
          <span>Naimal Book Shop · North Karachi Sector 5A/3</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
            >
              No thanks, browse store
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function OffersPopupModal({
  open,
  config,
  onClose,
  onExploreDeal,
  onOpenBulkQuote,
}: OffersPopupModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !config) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={config.title || 'Special Offer & Deal'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl animate-in fade-in zoom-in-95 duration-200">
        <PromoPopupCard
          config={config}
          onClose={onClose}
          onExploreDeal={(target) => {
            onExploreDeal(target);
            onClose();
          }}
          onOpenBulkQuote={() => {
            onClose();
            onOpenBulkQuote();
          }}
        />
      </div>
    </div>
  );
}
