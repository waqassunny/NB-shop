import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Flame, ShoppingBag, Sparkles } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { BookItem } from '../types/books';
import { BookCover } from './BookCover';

interface FlashSaleSectionProps {
  onAddToCart: (book: BookItem) => void;
  onInspectBook: (book: BookItem) => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function getCountdown(targetIso: string): CountdownParts {
  const targetMs = Date.parse(targetIso);
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const diff = Math.max(0, targetMs - Date.now());
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function FlashSaleSection({ onAddToCart, onInspectBook }: FlashSaleSectionProps) {
  const { flashSale, allItems } = useCatalog();
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(flashSale?.endDateIso ?? '')
  );

  useEffect(() => {
    if (!flashSale?.endDateIso) return;
    setCountdown(getCountdown(flashSale.endDateIso));
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(flashSale.endDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [flashSale?.endDateIso]);

  const featuredDeals = useMemo(() => {
    if (!flashSale || !flashSale.enabled) return [];
    const byId = new Map(allItems.map((item) => [item.id, item]));
    const picked: BookItem[] = [];
    for (const id of flashSale.bookIds) {
      const found = byId.get(id);
      if (found) picked.push(found);
    }
    if (picked.length < 4) {
      const fallback = allItems.filter(
        (item) =>
          item.originalPricePkr &&
          item.originalPricePkr > item.pricePkr &&
          !picked.some((p) => p.id === item.id)
      );
      for (const item of fallback) {
        picked.push(item);
        if (picked.length >= 4) break;
      }
    }
    return picked.slice(0, 4);
  }, [flashSale, allItems]);

  if (!flashSale || !flashSale.enabled || featuredDeals.length === 0) {
    return null;
  }

  return (
    <section
      id="flash-sale"
      aria-label="Flash Sale Deal of the Week"
      className="py-8 sm:py-10 bg-surface-canvas"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-ink-950 via-navy-900 to-royal-700 border-2 border-gold-400/75 shadow-xl">
          {/* Top Banner Row with Live Countdown */}
          <div className="px-5 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-white/10">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400 text-ink-950 text-[11px] font-extrabold tracking-wide uppercase">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  {flashSale.badgeText}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-gold-100 text-[11px] font-bold">
                  <Sparkles className="w-3 h-3 text-gold-400" aria-hidden="true" />
                  {flashSale.discountLabel}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {flashSale.title}
              </h2>
              {flashSale.subtitle && (
                <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                  {flashSale.subtitle}
                </p>
              )}
            </div>

            {/* Countdown Timer Tiles */}
            <div className="shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-400 mb-2">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{countdown.expired ? 'Offer Ended — Check Back Soon' : 'Ends In'}</span>
              </div>
              <div
                className="flex items-center gap-2"
                role="timer"
                aria-live="off"
                aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds remaining`}
              >
                {[
                  { label: 'Days', value: pad2(countdown.days) },
                  { label: 'Hrs', value: pad2(countdown.hours) },
                  { label: 'Min', value: pad2(countdown.minutes) },
                  { label: 'Sec', value: pad2(countdown.seconds) },
                ].map((unit, idx) => (
                  <React.Fragment key={unit.label}>
                    <div className="w-14 sm:w-16 rounded-xl bg-ink-950/90 border border-gold-400/50 py-2 text-center shadow-inner">
                      <div className="font-mono text-xl sm:text-2xl font-extrabold text-gold-400 tabular-nums leading-none">
                        {unit.value}
                      </div>
                      <div className="text-[10px] font-semibold text-blue-200 uppercase tracking-wider mt-1">
                        {unit.label}
                      </div>
                    </div>
                    {idx < 3 && (
                      <span className="font-mono text-lg font-bold text-gold-400/80" aria-hidden="true">
                        :
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Deal Cards Row */}
          <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white/5">
            {featuredDeals.map((book) => {
              const hasDiscount =
                typeof book.originalPricePkr === 'number' && book.originalPricePkr > book.pricePkr;
              const discountPct = hasDiscount
                ? Math.round(
                    ((book.originalPricePkr! - book.pricePkr) / book.originalPricePkr!) * 100
                  )
                : null;

              return (
                <article
                  key={book.id}
                  className="group bg-surface-elevated rounded-xl p-3.5 flex gap-3.5 items-center border border-blue-200/80 hover:border-gold-400 shadow-md transition-all duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onInspectBook(book)}
                    aria-label={`Inspect ${book.title}`}
                    className="w-20 shrink-0 cursor-pointer transition-transform group-hover:scale-105"
                  >
                    <BookCover book={book} />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded-full bg-gold-400 text-ink-950 text-[10px] font-extrabold">
                          {discountPct ? `-${discountPct}%` : 'Deal'}
                        </span>
                        <span className="text-[10px] font-semibold text-royal-700 truncate">
                          {book.availability}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-[13px] font-bold text-ink-950 leading-snug line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onInspectBook(book)}
                          className="text-left hover:text-royal-700 cursor-pointer"
                        >
                          {book.title}
                        </button>
                      </h3>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{book.author}</p>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <div>
                        {hasDiscount && (
                          <p className="font-mono text-[10px] text-slate-400 line-through tabular-nums leading-none">
                            Rs. {book.originalPricePkr!.toLocaleString()}
                          </p>
                        )}
                        <p className="font-mono text-sm font-extrabold text-royal-700 tabular-nums">
                          Rs. {book.pricePkr.toLocaleString()}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToCart(book)}
                        aria-label={`Add ${book.title} to bag`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-ink-950 hover:bg-royal-700 text-gold-400 hover:text-white text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
