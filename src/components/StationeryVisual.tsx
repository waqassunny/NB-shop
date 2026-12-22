import React from 'react';
import {
  Briefcase,
  FileSpreadsheet,
  FolderArchive,
  Layers,
  PenTool,
  Presentation,
  Printer,
  StickyNote,
} from 'lucide-react';
import type { BookItem } from '../types/books';

interface StationeryVisualProps {
  item: BookItem;
  active?: boolean;
}

function getGroupIcon(item: BookItem) {
  switch (item.stationeryGroup) {
    case 'Paper & Printing':
      return item.id.includes('toner') ? Printer : Layers;
    case 'Filing & Archives':
      return FolderArchive;
    case 'Writing & Desk':
      return item.id.includes('sticky') ? StickyNote : PenTool;
    case 'Boards & Presentation':
      return Presentation;
    case 'Corporate Executive':
      return item.id.includes('register') ? FileSpreadsheet : Briefcase;
    default:
      return Briefcase;
  }
}

export const StationeryVisual = React.memo(function StationeryVisual({
  item,
  active = false,
}: StationeryVisualProps) {
  const Icon = getGroupIcon(item);
  const [imgFailed, setImgFailed] = React.useState(false);

  if (item.coverImage && !imgFailed) {
    return (
      <div
        className={`relative aspect-[4/3] w-full rounded-xl overflow-hidden border transition-all duration-300 select-none bg-amber-50 ${
          active
            ? 'border-amber-500 shadow-lg ring-2 ring-amber-300/70'
            : 'border-amber-200/90 shadow-sm'
        }`}
      >
        <img
          src={item.coverImage}
          alt={item.title}
          width={640}
          height={480}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-gold-400 text-ink-950 text-[10px] font-mono font-extrabold shadow-xs">
          B2B Ready
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] w-full rounded-xl overflow-hidden border transition-all duration-300 select-none flex flex-col justify-between p-4 ${
        active
          ? 'border-amber-500 shadow-lg ring-2 ring-amber-300/70'
          : 'border-amber-200/90 shadow-sm'
      }`}
      style={{
        background: `linear-gradient(135deg, #FFFBEB 0%, ${item.coverPalette.bg} 55%, #FDE68A 100%)`,
        color: '#451A03',
      }}
      aria-label={`${item.title} preview`}
    >
      {/* Subtle geometric golden stationery grid watermark */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 240 180"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0 45H240M0 90H240M0 135H240M60 0V180M120 0V180M180 0V180"
          stroke={item.coverPalette.accent}
          strokeWidth="0.9"
        />
        <circle cx="200" cy="36" r="34" stroke={item.coverPalette.accent} strokeWidth="1.5" />
      </svg>

      {/* Top Tag + SKU */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 rounded-md bg-white/80 border border-amber-300/80 text-[10px] font-bold tracking-wide text-amber-900 truncate">
          {item.stationeryGroup || 'Office Supply'}
        </span>
        <span className="font-mono text-[10px] text-amber-900/80 shrink-0">
          {item.isbn.replace('SKU-', '')}
        </span>
      </div>

      {/* Center Tactile Icon Emblems */}
      <div className="relative z-10 my-auto flex items-center justify-center">
        <div className="w-14 h-14 rounded-2xl bg-white/80 backdrop-blur-xs border border-amber-300/80 flex items-center justify-center shadow-sm">
          <Icon className="w-7 h-7 text-amber-700" aria-hidden="true" />
        </div>
      </div>

      {/* Bottom Pack Info */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-amber-300/60 pt-2 text-[10px] font-mono">
        <span className="text-amber-950 font-semibold truncate">{item.edition}</span>
        <span className="px-1.5 py-0.5 rounded bg-gold-400 text-ink-950 font-extrabold shrink-0">
          B2B Ready
        </span>
      </div>
    </div>
  );
});
