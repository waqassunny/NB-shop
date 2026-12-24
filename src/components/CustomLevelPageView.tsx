import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Heart,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type {
  AvailabilityStatus,
  BookItem,
  HeaderLevelAccentTone,
  HeaderNavLinkConfig,
  StorePage,
} from '../types/books';
import { BookCover } from './BookCover';

interface CustomLevelPageViewProps {
  level: HeaderNavLinkConfig;
  searchQuery: string;
  wishlistIds: string[];
  onNavigatePage: (page: StorePage) => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: BookItem) => void;
  onInspectBook: (book: BookItem) => void;
  onOpenBulkQuote: () => void;
}

const BANNER_GRADIENT_BY_TONE: Record<HeaderLevelAccentTone, string> = {
  royal: 'from-navy-900 via-royal-700 to-royal-600',
  gold: 'from-ink-950 via-amber-900 to-amber-700',
  emerald: 'from-ink-950 via-emerald-900 to-emerald-700',
  navy: 'from-ink-950 via-navy-900 to-royal-700',
};

export function CustomLevelPageView({
  level,
  searchQuery,
  wishlistIds,
  onNavigatePage,
  onToggleWishlist,
  onAddToCart,
  onInspectBook,
  onOpenBulkQuote,
}: CustomLevelPageViewProps) {
  const { allItems } = useCatalog();
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityStatus>('All');

  const tone: HeaderLevelAccentTone = level.accentTone ?? 'royal';
  const gradientClass = BANNER_GRADIENT_BY_TONE[tone] ?? BANNER_GRADIENT_BY_TONE.royal;

  const matchedBooks = useMemo(() => {
    const catSet = new Set(level.categories ?? []);
    const idSet = new Set(level.bookIds ?? []);
    const q = searchQuery.trim().toLowerCase();

    return allItems.filter((book) => {
      const belongs = idSet.has(book.id) || catSet.has(book.category);
      if (!belongs) return false;
      if (availabilityFilter !== 'All' && book.availability !== availabilityFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q)
      );
    });
  }, [allItems, level.categories, level.bookIds, searchQuery, availabilityFilter]);

  return (
    <div id="department-catalog" className="min-h-[70vh] bg-surface-canvas pb-16">
      {/* Level Hero Banner */}
      <section className={`bg-gradient-to-br ${gradientClass} text-white py-12 sm:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <button
            type="button"
            onClick={() => onNavigatePage('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-gold-400 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home Storefront</span>
          </button>

          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-gold-400 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{level.kicker || 'Curated Book Collection'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              {level.label}
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              {level.description ||
                `Shop original ${level.label} editions with Cash on Delivery inside Pakistan and worldwide WhatsApp ordering.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenBulkQuote}
              className="px-5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              Request Bulk / School Quote
            </button>
            <a
              href="https://wa.me/923412170973"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-gold-400" aria-hidden="true" />
              <span>Ask on WhatsApp (+92 341 2170973)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Filter Bar & Books Grid */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Showing <span className="font-bold text-ink-950">{matchedBooks.length}</span>{' '}
            {matchedBooks.length === 1 ? 'title' : 'titles'}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'In Stock', 'Bulk Available', 'On Order'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setAvailabilityFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  availabilityFilter === status
                    ? 'bg-royal-700 text-white border-royal-700'
                    : 'bg-white text-ink-950 border-slate-200 hover:bg-blue-50'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {matchedBooks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
            <BookOpen className="w-10 h-10 text-royal-700 mx-auto" aria-hidden="true" />
            <div className="max-w-md mx-auto space-y-1">
              <h2 className="text-lg font-bold text-ink-950">
                No titles assigned to {level.label} yet
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Need a specific book or syllabus list for {level.label}? Contact our sourcing team
                on WhatsApp or submit a bulk quotation request.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenBulkQuote}
                className="px-4 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold cursor-pointer"
              >
                Request Books
              </button>
              <a
                href="https://wa.me/923412170973"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-royal-700 hover:bg-navy-900 text-white text-xs font-bold"
              >
                WhatsApp +92 341 2170973
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {matchedBooks.map((book) => {
              const wishlisted = wishlistIds.includes(book.id);
              return (
                <article
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200/90 hover:border-royal-500 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden group"
                >
                  <button
                    type="button"
                    onClick={() => onInspectBook(book)}
                    className="relative p-4 bg-surface-soft/70 flex items-center justify-center cursor-pointer"
                  >
                    <BookCover book={book} className="max-w-[168px] mx-auto" />
                  </button>

                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-royal-700">
                      <span className="truncate">{book.category}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 shrink-0">
                        <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span className="text-slate-700">{book.rating.toFixed(1)}</span>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-ink-950 line-clamp-2 leading-snug">
                      {book.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">{book.author}</p>

                    <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-slate-100">
                      <div>
                        <span className="font-mono text-base font-bold text-ink-950">
                          Rs. {book.pricePkr.toLocaleString()}
                        </span>
                        {book.originalPricePkr && (
                          <span className="ml-1.5 font-mono text-[11px] text-slate-400 line-through">
                            Rs. {book.originalPricePkr.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(book.id)}
                        aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
                        />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onInspectBook(book)}
                        className="px-2.5 py-2 rounded-xl bg-surface-soft hover:bg-blue-100 text-ink-950 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-royal-700" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(book)}
                        className="px-2.5 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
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
        )}
      </section>
    </div>
  );
}
