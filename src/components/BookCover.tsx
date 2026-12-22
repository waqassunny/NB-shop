import React, { useState } from 'react';
import { BookItem } from '../types/books';

interface BookCoverProps {
  book: BookItem;
  className?: string;
  active3D?: boolean;
  eager?: boolean;
}

export const BookCover = React.memo(function BookCover({
  book,
  className = '',
  active3D = false,
  eager = false,
}: BookCoverProps) {
  const { bg, accent, text, motif } = book.coverPalette;
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(book.coverImage) && !imgFailed;

  return (
    <div className={`book-3d-wrap w-full ${className}`}>
      <div
        className={`book-3d-object relative aspect-[3/4] w-full overflow-hidden rounded-r-lg rounded-l-sm select-none ${
          active3D ? 'book-3d-object-active' : ''
        }`}
        style={{ backgroundColor: bg, color: text }}
        aria-label={`Book cover for ${book.title}`}
      >
        {showPhoto ? (
          <img
            src={book.coverImage}
            alt={book.title}
            width={183}
            height={244}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <>
            {/* Geometric SVG Motif */}
            <svg
              className="absolute inset-0 h-full w-full opacity-20 pointer-events-none"
              viewBox="0 0 240 320"
              fill="none"
              aria-hidden="true"
            >
              {motif === 'grid' && (
                <g stroke={accent} strokeWidth="1">
                  <path d="M40 0V320M80 0V320M120 0V320M160 0V320M200 0V320" />
                  <path d="M0 64H240M0 128H240M0 192H240M0 256H240" />
                  <circle cx="160" cy="210" r="56" strokeWidth="2" />
                </g>
              )}
              {motif === 'crest' && (
                <g stroke={accent} strokeWidth="1.5">
                  <circle cx="125" cy="195" r="64" />
                  <circle cx="125" cy="195" r="46" />
                  <path d="M125 115V275M45 195H205" />
                </g>
              )}
              {motif === 'circuit' && (
                <g stroke={accent} strokeWidth="1.5">
                  <path d="M36 220H110L135 195H210" />
                  <path d="M36 245H145L175 215H225" />
                  <circle cx="110" cy="220" r="4" fill={accent} />
                  <circle cx="175" cy="215" r="4" fill={accent} />
                  <rect x="155" y="150" width="42" height="42" rx="4" />
                </g>
              )}
              {motif === 'wave' && (
                <g stroke={accent} strokeWidth="1.5">
                  <path d="M20 210C70 175 130 245 220 195" />
                  <path d="M20 232C70 197 130 267 220 217" />
                  <path d="M20 254C70 219 130 289 220 239" />
                </g>
              )}
              {motif === 'column' && (
                <g stroke={accent} strokeWidth="1.5">
                  <rect x="52" y="160" width="144" height="120" />
                  <path d="M76 160V280M108 160V280M140 160V280M172 160V280" />
                </g>
              )}
              {motif === 'folio' && (
                <g stroke={accent} strokeWidth="1.5">
                  <rect x="44" y="34" width="164" height="252" />
                  <rect x="52" y="42" width="148" height="236" />
                </g>
              )}
            </svg>

            {/* Cover Typography */}
            <div className="relative z-10 flex h-full flex-col justify-between p-5 pl-6">
              <div>
                <div
                  className="h-1 w-10 mb-3 rounded-xs"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true"
                />
                <p className="text-[11px] font-medium tracking-wide opacity-80 truncate">
                  {book.publisher}
                </p>
              </div>

              <div className="my-auto py-3">
                <h4 className="font-display text-base sm:text-lg font-semibold leading-snug line-clamp-4">
                  {book.title}
                </h4>
                <p className="mt-2 text-xs opacity-85 line-clamp-2">{book.author}</p>
              </div>

              <div className="flex items-center justify-between border-t border-white/20 pt-2.5 text-[10px] font-mono opacity-85">
                <span className="truncate">{book.edition}</span>
                <span className="shrink-0 ml-2" style={{ color: accent }}>
                  {book.binding}
                </span>
              </div>
            </div>
          </>
        )}

        {/* 3D Hardcover Spine Groove & Layered Paper Pages Edge */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-black/10 to-transparent border-r border-white/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-1 right-0 w-1.5 bg-gradient-to-l from-amber-50/75 via-slate-200/45 to-transparent border-l border-black/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-2 bottom-0 h-1 bg-gradient-to-t from-amber-50/50 to-transparent"
          aria-hidden="true"
        />
      </div>
    </div>
  );
});
