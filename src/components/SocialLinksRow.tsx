import React from 'react';
import { MessageCircle } from 'lucide-react';
import type { SocialLinkItem, SocialPlatform } from '../types/books';

interface SocialLinksRowProps {
  items: SocialLinkItem[];
  variant?: 'dark' | 'light';
  showLabels?: boolean;
  className?: string;
}

function PlatformIcon({ platform, className = 'w-4 h-4' }: { platform: SocialPlatform; className?: string }) {
  switch (platform) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13A22.7 22.7 0 0 0 14.3 3c-2.46 0-4.14 1.5-4.14 4.26V9.6H7.4v3.2h2.76V21h3.34Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.27 0 .53.04.77.12V9.67a5.65 5.65 0 0 0-.77-.05A5.69 5.69 0 0 0 4.18 15.3 5.69 5.69 0 0 0 9.86 21a5.69 5.69 0 0 0 5.68-5.69V9.01a7.35 7.35 0 0 0 4.28 1.37V7.3a4.28 4.28 0 0 1-3.22-1.48Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
        </svg>
      );
    case 'whatsapp':
    default:
      return <MessageCircle className={className} aria-hidden="true" />;
  }
}

const PLATFORM_ACCENT: Record<SocialPlatform, string> = {
  facebook: 'hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2]',
  instagram: 'hover:bg-[#E1306C] hover:text-white hover:border-[#E1306C]',
  tiktok: 'hover:bg-ink-950 hover:text-gold-400 hover:border-gold-400',
  youtube: 'hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000]',
  whatsapp: 'hover:bg-emerald-600 hover:text-white hover:border-emerald-600',
};

function isSafeHttpUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return lower.startsWith('https://') || lower.startsWith('http://');
}

export function SocialLinksRow({
  items,
  variant = 'dark',
  showLabels = false,
  className = '',
}: SocialLinksRowProps) {
  const active = items.filter((item) => item.enabled && isSafeHttpUrl(item.url));
  if (active.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {active.map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${item.label} (${item.handle})`}
          title={`${item.label}: ${item.handle}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors ${
            showLabels ? 'px-3 py-1.5 text-xs font-semibold' : 'p-2'
          } ${
            variant === 'dark'
              ? 'bg-white/10 border-white/15 text-slate-200'
              : 'bg-surface-elevated border-blue-200 text-ink-950 shadow-xs'
          } ${PLATFORM_ACCENT[item.platform] ?? ''}`}
        >
          <PlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
          {showLabels && <span>{item.label}</span>}
        </a>
      ))}
    </div>
  );
}
