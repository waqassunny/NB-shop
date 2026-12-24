import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { ALL_CATEGORIES, FEATURED_AUTHORS } from '../data/catalog';
import { useInViewport } from '../hooks/useInViewport';
import { AvailabilityStatus, BookCategory, BookItem } from '../types/books';
import { BookCover } from './BookCover';

export type ShelfTab = 'all' | 'bestsellers' | 'new_arrivals' | 'deals' | 'wishlist';

interface FeaturedBooksSectionProps {
  selectedCategory: BookCategory | 'All';
  onSelectCategory: (category: BookCategory | 'All') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  shelfTab: ShelfTab;
  onShelfTabChange: (tab: ShelfTab) => void;
  wishlistIds: string[];
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: BookItem) => void;
  onInspectBook: (book: BookItem) => void;
}

/**
 * Screenshot-accurate Featured Book Card (Blue, Yellow, Black & White theme)
 */
function FeaturedReplicaCard({
  book,
  saved,
  isHighlighted,
  index,
  prefersReducedMotion,
  disableScrollAnim = false,
  onToggleWishlist,
  onInspectBook,
  onAddToCart,
}: {
  book: BookItem;
  saved: boolean;
  isHighlighted: boolean;
  index: number;
  prefersReducedMotion: boolean | null;
  disableScrollAnim?: boolean;
  onToggleWishlist: (id: string) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
}) {
  const cardClasses = `group bg-surface-elevated rounded-xl overflow-hidden flex flex-col justify-between border transition-all duration-300 h-full ${
    isHighlighted
      ? 'border-ink-950 card-3d-surface-active ring-2 ring-gold-400/75'
      : 'border-royal-700/35 card-3d-surface hover:border-ink-950'
  }`;

  const cardInner = (
    <>
      {/* Top Book Image Area with Brand Ribbon */}
      <div className="relative pt-4 pb-0 bg-gradient-to-b from-surface-soft to-surface-elevated">
        <button
          type="button"
          onClick={() => onToggleWishlist(book.id)}
          aria-label={
            saved ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`
          }
          className="absolute top-2.5 right-2.5 z-20 w-8 h-8 inline-flex items-center justify-center rounded-full bg-surface-elevated/95 border border-blue-200 text-slate-600 hover:border-ink-950 transition-colors cursor-pointer"
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              saved ? 'fill-royal-700 text-royal-700' : 'text-slate-500'
            }`}
          />
        </button>

        {/* Centered 3:4 Hardcover */}
        <div className="px-5 pb-3 flex justify-center">
          <button
            type="button"
            onClick={() => onInspectBook(book)}
            aria-label={`View ${book.title}`}
            className={`w-32 sm:w-36 transition-transform duration-300 cursor-pointer ${
              isHighlighted ? 'scale-[1.04]' : 'group-hover:scale-[1.04]'
            }`}
          >
            <BookCover book={book} active3D={isHighlighted} />
          </button>
        </div>

        {/* Sale Pill + NAIMAL BOOK SHOP Ribbon + Floating Circular Bag Button */}
        <div className="relative mt-1">
          <span className="absolute -top-6 left-2.5 z-20 px-3 py-0.5 rounded-full bg-gold-400 text-ink-950 text-[11px] font-bold shadow-xs">
            Sale
          </span>

          <div className="bg-royal-700 text-white py-1 px-3 pr-11 text-[10px] font-bold tracking-wider uppercase truncate">
            NAIMAL BOOK SHOP
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(book)}
            aria-label={`Quick add ${book.title} to bag`}
            className="absolute -top-3.5 right-2.5 z-20 w-9 h-9 rounded-full bg-ink-950 hover:bg-gold-400 text-gold-400 hover:text-ink-950 border-2 border-surface-elevated inline-flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Details Area */}
      <div className="p-3.5 pt-3 flex-1 flex flex-col justify-between">
        <div>
          <h3
            className="text-xs sm:text-sm font-bold text-ink-950 truncate"
            title={book.title}
          >
            {book.title}
          </h3>

          <div className="mt-1.5 flex items-baseline gap-2">
            {book.originalPricePkr && (
              <span className="font-mono tabular-nums text-xs text-slate-400 line-through">
                Rs.{book.originalPricePkr.toLocaleString()}
              </span>
            )}
            <span className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-royal-700">
              Rs.{book.pricePkr.toLocaleString()}
            </span>
          </div>

          {/* 5 Yellow Stars + Rating + Review Count */}
          <div className="mt-2 flex items-center gap-1 text-xs">
            <div className="flex items-center text-gold-400" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star key={idx} className="w-3.5 h-3.5 fill-gold-400 text-gold-400" />
              ))}
            </div>
            <span className="font-mono font-bold text-ink-950 ml-0.5">
              {book.rating.toFixed(1)}
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              ({book.reviewCount})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onInspectBook(book)}
          className={`mt-3.5 w-full py-2.5 min-h-[38px] rounded-full text-xs font-bold tracking-wide uppercase transition-colors cursor-pointer ${
            isHighlighted
              ? 'bg-ink-950 text-gold-400 hover:bg-royal-700 hover:text-white'
              : 'bg-royal-700 hover:bg-ink-950 text-white'
          }`}
        >
          SHOP NOW
        </button>
      </div>
    </>
  );

  if (disableScrollAnim) {
    return (
      <article className={`${cardClasses} hover:-translate-y-1.5 hover:scale-[1.02]`}>
        {cardInner}
      </article>
    );
  }

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: isHighlighted ? -6 : 0,
              scale: isHighlighted ? 1.02 : 1,
            }
      }
      whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.025, rotateX: 2, rotateY: -2 }}
      transition={{
        type: 'spring',
        stiffness: 250,
        damping: 22,
        delay: Math.min(index * 0.04, 0.25),
      }}
      className={cardClasses}
    >
      {cardInner}
    </motion.article>
  );
}

function BookShopCard({
  book,
  saved,
  isHighlighted,
  index,
  prefersReducedMotion,
  disableScrollAnim = false,
  onToggleWishlist,
  onInspectBook,
  onAddToCart,
}: {
  book: BookItem;
  saved: boolean;
  isHighlighted: boolean;
  index: number;
  prefersReducedMotion: boolean | null;
  disableScrollAnim?: boolean;
  onToggleWishlist: (id: string) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
}) {
  const discountPct =
    book.originalPricePkr && book.originalPricePkr > book.pricePkr
      ? Math.round(((book.originalPricePkr - book.pricePkr) / book.originalPricePkr) * 100)
      : 0;

  const cardClasses = `group bg-surface-elevated rounded-xl p-4 flex flex-col justify-between border transition-all duration-300 h-full ${
    isHighlighted
      ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/75'
      : 'border-blue-200/80 card-3d-surface hover:border-ink-950'
  }`;

  const cardInner = (
    <>
      <div>
        <div className="relative bg-surface-soft rounded-lg p-3.5 mb-3.5 flex items-center justify-center">
          {discountPct > 0 && (
            <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[10px] font-bold bg-gold-400 text-ink-950 rounded-xs font-mono">
              -{discountPct}%
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleWishlist(book.id)}
            aria-label={
              saved
                ? `Remove ${book.title} from wishlist`
                : `Save ${book.title} to wishlist`
            }
            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 inline-flex items-center justify-center rounded-md bg-surface-elevated border border-blue-200 text-slate-600 hover:border-ink-950 transition-colors cursor-pointer"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                saved ? 'fill-royal-700 text-royal-700' : 'text-slate-500'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onInspectBook(book)}
            className={`w-32 sm:w-36 transition-transform duration-300 cursor-pointer ${
              isHighlighted ? '-translate-y-1 scale-[1.03]' : 'group-hover:-translate-y-1'
            }`}
            aria-label={`View ${book.title}`}
          >
            <BookCover book={book} active3D={isHighlighted} />
          </button>
        </div>

        <p className="text-[11px] font-medium text-royal-700 truncate">
          {book.category} · {book.availability}
        </p>

        <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-ink-950 leading-snug line-clamp-2 min-h-[2.5rem]">
          {book.title}
        </h3>
        <p className="mt-1 text-xs text-slate-600 truncate">{book.author}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-ink-950">
            Rs. {book.pricePkr.toLocaleString()}
          </span>
          {book.originalPricePkr && (
            <span className="font-mono tabular-nums text-xs text-slate-400 line-through">
              Rs. {book.originalPricePkr.toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAddToCart(book)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isHighlighted
                ? 'bg-ink-950 text-gold-400 hover:bg-royal-700 hover:text-white'
                : 'bg-royal-700 hover:bg-ink-950 text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            onClick={() => onInspectBook(book)}
            aria-label={`Quick view for ${book.title}`}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-ink-950 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  if (disableScrollAnim) {
    return (
      <article className={`${cardClasses} hover:-translate-y-1.5 hover:scale-[1.02]`}>
        {cardInner}
      </article>
    );
  }

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: isHighlighted ? -6 : 0,
              scale: isHighlighted ? 1.02 : 1,
            }
      }
      whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.025, rotateX: 2, rotateY: -2 }}
      transition={{
        type: 'spring',
        stiffness: 250,
        damping: 22,
        delay: Math.min(index * 0.04, 0.25),
      }}
      className={cardClasses}
    >
      {cardInner}
    </motion.article>
  );
}

export function FeaturedBooksSection({
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  shelfTab,
  onShelfTabChange,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onInspectBook,
}: FeaturedBooksSectionProps) {
  const { books: catalogBooks } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityStatus>('All');
  const [showFullGrid, setShowFullGrid] = useState(false);

  const [isFeaturedPaused, setIsFeaturedPaused] = useState(false);
  const [isFeaturedHovered, setIsFeaturedHovered] = useState(false);
  const [featuredDir, setFeaturedDir] = useState<'left' | 'right'>('left');

  const [isNovelsPaused, setIsNovelsPaused] = useState(false);
  const [isNovelsHovered, setIsNovelsHovered] = useState(false);
  const [novelsDir, setNovelsDir] = useState<'left' | 'right'>('right');

  const [isAcademicPaused, setIsAcademicPaused] = useState(false);
  const [isAcademicHovered, setIsAcademicHovered] = useState(false);
  const [academicDir, setAcademicDir] = useState<'left' | 'right'>('left');

  const [isNewPaused, setIsNewPaused] = useState(false);
  const [isNewHovered, setIsNewHovered] = useState(false);
  const [newDir, setNewDir] = useState<'left' | 'right'>('right');

  const [isGridPaused, setIsGridPaused] = useState(false);
  const [isAuthorPaused, setIsAuthorPaused] = useState(false);

  const [activeGridIdx, setActiveGridIdx] = useState(0);
  const [activeAuthorIdx, setActiveAuthorIdx] = useState(0);

  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('320px');

  const isFilteredMode =
    showFullGrid ||
    selectedCategory !== 'All' ||
    searchQuery.trim() !== '' ||
    shelfTab !== 'all' ||
    availabilityFilter !== 'All';

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogBooks.filter((book) => {
      const matchesTab =
        shelfTab === 'all' ||
        (shelfTab === 'bestsellers' && book.featured) ||
        (shelfTab === 'new_arrivals' && book.isNewArrival) ||
        (shelfTab === 'deals' && book.isDealBundle) ||
        (shelfTab === 'wishlist' && wishlistIds.includes(book.id));

      const matchesCategory =
        selectedCategory === 'All' || book.category === selectedCategory;
      const matchesAvailability =
        availabilityFilter === 'All' || book.availability === availabilityFilter;
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.publisher.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q);

      return matchesTab && matchesCategory && matchesAvailability && matchesSearch;
    });
  }, [catalogBooks, shelfTab, wishlistIds, selectedCategory, availabilityFilter, searchQuery]);

  const featuredCarouselBooks = useMemo(
    () => catalogBooks.filter((b) => b.featured || b.isDealBundle).slice(0, 18),
    [catalogBooks]
  );
  const novelsCarouselBooks = useMemo(
    () =>
      catalogBooks.filter(
        (b) => b.studyLevel === 'novels' || b.category === 'Novels & Literary Fiction'
      ),
    [catalogBooks]
  );
  const academicBooks = useMemo(
    () =>
      catalogBooks.filter((b) =>
        [
          'Medical & Nursing Books',
          'O Level and A Level Books',
          'Cambridge Curriculum Books',
          'Law Books',
          'University and Academic Books',
          'Computer Science and IT Books',
          'School and College Textbooks',
        ].includes(b.category)
      ),
    [catalogBooks]
  );
  const newArrivalBooks = useMemo(
    () => catalogBooks.filter((b) => b.isNewArrival || b.isDealBundle),
    [catalogBooks]
  );

  const buildLoopList = (items: BookItem[], minCards = 8): BookItem[] => {
    if (items.length === 0) return [];
    const out: BookItem[] = [];
    while (out.length < minCards) {
      out.push(...items);
    }
    return out;
  };

  const featuredLoopBooks = useMemo(
    () => buildLoopList(featuredCarouselBooks, 8),
    [featuredCarouselBooks]
  );
  const novelsLoopBooks = useMemo(
    () => buildLoopList(novelsCarouselBooks, 8),
    [novelsCarouselBooks]
  );
  const academicLoopBooks = useMemo(
    () => buildLoopList(academicBooks, 8),
    [academicBooks]
  );
  const newLoopBooks = useMemo(
    () => buildLoopList(newArrivalBooks, 8),
    [newArrivalBooks]
  );

  // Auto-spotlight: Filtered Catalog Cards
  useEffect(() => {
    if (!inView || isGridPaused || !isFilteredMode || filteredBooks.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveGridIdx((prev) => (prev + 1) % filteredBooks.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [inView, isGridPaused, isFilteredMode, filteredBooks.length]);

  // Auto-spotlight: Shop by Author Medallions
  useEffect(() => {
    if (!inView || isAuthorPaused) return;
    const timer = window.setInterval(() => {
      setActiveAuthorIdx((prev) => (prev + 1) % FEATURED_AUTHORS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [inView, isAuthorPaused]);

  const handleAuthorFilter = (authorName: string) => {
    const lastToken = authorName.split(' ').slice(-1)[0];
    onShelfTabChange('all');
    onSelectCategory('All');
    onSearchChange(lastToken);
    const booksEl = document.getElementById('books');
    if (booksEl) {
      booksEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section ref={sectionRef} id="books" className="bg-surface-card border-b border-blue-200/80 py-14">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* SHOP OUR FEATURED BOOKS — Continuous Slow Rotating Card Carousel */}
        {featuredLoopBooks.length > 0 && (
          <div
            className="mb-14"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsFeaturedHovered(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsFeaturedHovered(false);
            }}
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight text-ink-950 uppercase">
                SHOP OUR FEATURED BOOKS
              </h2>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFeaturedPaused((p) => !p)}
                  aria-label={isFeaturedPaused ? 'Resume featured books rotation' : 'Pause featured books rotation'}
                  className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isFeaturedPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedDir('left');
                    setIsFeaturedPaused(false);
                  }}
                  aria-label="Rotate featured books left"
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    featuredDir === 'left'
                      ? 'border-royal-700 bg-royal-700 text-white'
                      : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedDir('right');
                    setIsFeaturedPaused(false);
                  }}
                  aria-label="Rotate featured books right"
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    featuredDir === 'right'
                      ? 'border-royal-700 bg-royal-700 text-white'
                      : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
              <div
                className={`naimal-cards-marquee-track ${
                  featuredDir === 'right' ? 'naimal-cards-marquee-reverse' : ''
                } ${isFeaturedPaused || isFeaturedHovered ? 'naimal-cards-marquee-paused' : ''}`}
                style={
                  {
                    '--cards-marquee-duration': `${Math.max(48, featuredLoopBooks.length * 4.5)}s`,
                  } as React.CSSProperties
                }
              >
                {[0, 1].map((copyIdx) => (
                  <div
                    key={copyIdx}
                    aria-hidden={copyIdx === 1}
                    className="flex flex-nowrap shrink-0 gap-4 pr-4"
                  >
                    {featuredLoopBooks.map((book, idx) => (
                      <div
                        key={`feat-${copyIdx}-${book.id}-${idx}`}
                        className="w-[202px] sm:w-[212px] shrink-0"
                      >
                        <FeaturedReplicaCard
                          book={book}
                          saved={wishlistIds.includes(book.id)}
                          isHighlighted={false}
                          index={idx}
                          prefersReducedMotion={prefersReducedMotion}
                          disableScrollAnim
                          onToggleWishlist={onToggleWishlist}
                          onInspectBook={onInspectBook}
                          onAddToCart={onAddToCart}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SHOP OUR BESTSELLING NOVELS — Continuous Slow Rotating Card Carousel */}
        {novelsLoopBooks.length > 0 && (
          <div
            className="mb-14"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsNovelsHovered(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsNovelsHovered(false);
            }}
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight text-ink-950 uppercase">
                  SHOP OUR BESTSELLING NOVELS
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    onShelfTabChange('all');
                    onSelectCategory('Novels & Literary Fiction');
                    setShowFullGrid(true);
                  }}
                  className="text-xs font-bold text-royal-700 hover:text-ink-950 hover:underline cursor-pointer"
                >
                  View all {novelsCarouselBooks.length} novels →
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsNovelsPaused((p) => !p)}
                  aria-label={
                    isNovelsPaused
                      ? 'Resume novels slider rotation'
                      : 'Pause novels slider rotation'
                  }
                  className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isNovelsPaused ? (
                    <Play className="w-3.5 h-3.5 ml-0.5" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNovelsDir('left');
                    setIsNovelsPaused(false);
                  }}
                  aria-label="Rotate novels left"
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    novelsDir === 'left'
                      ? 'border-royal-700 bg-royal-700 text-white'
                      : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNovelsDir('right');
                    setIsNovelsPaused(false);
                  }}
                  aria-label="Rotate novels right"
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    novelsDir === 'right'
                      ? 'border-royal-700 bg-royal-700 text-white'
                      : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
              <div
                className={`naimal-cards-marquee-track ${
                  novelsDir === 'right' ? 'naimal-cards-marquee-reverse' : ''
                } ${isNovelsPaused || isNovelsHovered ? 'naimal-cards-marquee-paused' : ''}`}
                style={
                  {
                    '--cards-marquee-duration': `${Math.max(54, novelsLoopBooks.length * 4.8)}s`,
                  } as React.CSSProperties
                }
              >
                {[0, 1].map((copyIdx) => (
                  <div
                    key={copyIdx}
                    aria-hidden={copyIdx === 1}
                    className="flex flex-nowrap shrink-0 gap-4 pr-4"
                  >
                    {novelsLoopBooks.map((book, idx) => (
                      <div
                        key={`novel-${copyIdx}-${book.id}-${idx}`}
                        className="w-[202px] sm:w-[212px] shrink-0"
                      >
                        <FeaturedReplicaCard
                          book={book}
                          saved={wishlistIds.includes(book.id)}
                          isHighlighted={false}
                          index={idx}
                          prefersReducedMotion={prefersReducedMotion}
                          disableScrollAnim
                          onToggleWishlist={onToggleWishlist}
                          onInspectBook={onInspectBook}
                          onAddToCart={onAddToCart}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Storefront Shelf Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Storefront Shelves' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'new_arrivals', label: 'New Arrivals' },
                { id: 'deals', label: 'Deal Bundles' },
                { id: 'wishlist', label: `Wishlist (${wishlistIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onShelfTabChange(tab.id);
                  setShowFullGrid(tab.id !== 'all');
                }}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  shelfTab === tab.id
                    ? 'bg-gold-400 text-ink-950'
                    : 'bg-surface-soft text-ink-950 hover:bg-blue-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as BookCategory | 'All')}
              aria-label="Filter by book category"
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-surface-elevated border border-blue-200 rounded-lg text-ink-950"
            >
              <option value="All">All 12 Categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={availabilityFilter}
              onChange={(e) =>
                setAvailabilityFilter(e.target.value as 'All' | AvailabilityStatus)
              }
              aria-label="Filter by availability"
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-surface-elevated border border-blue-200 rounded-lg text-ink-950"
            >
              <option value="All">All Stock</option>
              <option value="In Stock">In Stock</option>
              <option value="Bulk Available">Bulk Available</option>
              <option value="On Order">On Order</option>
            </select>

            {isFilteredMode && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onSelectCategory('All');
                  onShelfTabChange('all');
                  setAvailabilityFilter('All');
                  setShowFullGrid(false);
                }}
                className="px-3 py-2 text-xs font-bold text-royal-700 hover:underline cursor-pointer"
              >
                Reset View
              </button>
            )}
          </div>
        </div>

        {/* Filtered Grid View vs Auto-Sliding Multi-Shelf Storefront View */}
        {isFilteredMode ? (
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsGridPaused(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsGridPaused(false);
            }}
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
                {shelfTab === 'wishlist'
                  ? 'Saved Wishlist Books'
                  : selectedCategory !== 'All'
                    ? selectedCategory
                    : searchQuery
                      ? `Search Results for "${searchQuery}"`
                      : 'Complete Book Catalog'}{' '}
                <span className="font-mono text-base font-normal text-slate-500">
                  ({filteredBooks.length})
                </span>
              </h2>
            </div>

            {filteredBooks.length === 0 ? (
              <div className="bg-surface-soft border border-blue-200 rounded-xl p-10 text-center">
                <h3 className="font-display text-xl font-semibold text-ink-950">
                  No matching books found
                </h3>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  Try another search keyword or reset filters to return to the bookstore shelves.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onSelectCategory('All');
                    onShelfTabChange('all');
                    setAvailabilityFilter('All');
                    setShowFullGrid(false);
                  }}
                  className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-ink-950 rounded-lg cursor-pointer"
                >
                  Back to Storefront Shelves
                </button>
              </div>
            ) : (
              <div className="perspective-3d grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                {filteredBooks.map((book, idx) => (
                  <BookShopCard
                    key={book.id}
                    book={book}
                    saved={wishlistIds.includes(book.id)}
                    isHighlighted={idx === activeGridIdx % filteredBooks.length}
                    index={idx}
                    prefersReducedMotion={prefersReducedMotion}
                    onToggleWishlist={onToggleWishlist}
                    onInspectBook={onInspectBook}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-14">
            {/* Shelf 1: Cambridge O/A Level, Law & University Editions (Continuous Slow Carousel) */}
            {academicLoopBooks.length > 0 && (
              <div
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setIsAcademicHovered(true);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setIsAcademicHovered(false);
                }}
              >
                <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-3 border-b-2 border-royal-700">
                  <div>
                    <p className="text-xs font-bold text-royal-700 mb-1">
                      Academic &amp; Exam Preparation
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
                      Cambridge, Law &amp; University Textbooks
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsAcademicPaused((p) => !p)}
                        aria-label={isAcademicPaused ? 'Resume academic shelf rotation' : 'Pause academic shelf rotation'}
                        className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {isAcademicPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAcademicDir('left');
                          setIsAcademicPaused(false);
                        }}
                        aria-label="Rotate academic textbooks left"
                        className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          academicDir === 'left'
                            ? 'border-royal-700 bg-royal-700 text-white'
                            : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAcademicDir('right');
                          setIsAcademicPaused(false);
                        }}
                        aria-label="Rotate academic textbooks right"
                        className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          academicDir === 'right'
                            ? 'border-royal-700 bg-royal-700 text-white'
                            : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFullGrid(true)}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-royal-700 hover:text-ink-950 whitespace-nowrap cursor-pointer"
                    >
                      <span>Browse All {catalogBooks.length} Titles</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
                  <div
                    className={`naimal-cards-marquee-track ${
                      academicDir === 'right' ? 'naimal-cards-marquee-reverse' : ''
                    } ${isAcademicPaused || isAcademicHovered ? 'naimal-cards-marquee-paused' : ''}`}
                    style={
                      {
                        '--cards-marquee-duration': `${Math.max(56, academicLoopBooks.length * 4.8)}s`,
                      } as React.CSSProperties
                    }
                  >
                    {[0, 1].map((copyIdx) => (
                      <div
                        key={copyIdx}
                        aria-hidden={copyIdx === 1}
                        className="flex flex-nowrap shrink-0 gap-4 sm:gap-5 pr-4 sm:pr-5"
                      >
                        {academicLoopBooks.map((book, idx) => (
                          <div
                            key={`acad-${copyIdx}-${book.id}-${idx}`}
                            className="w-[215px] sm:w-[235px] shrink-0"
                          >
                            <BookShopCard
                              book={book}
                              saved={wishlistIds.includes(book.id)}
                              isHighlighted={false}
                              index={idx}
                              prefersReducedMotion={prefersReducedMotion}
                              disableScrollAnim
                              onToggleWishlist={onToggleWishlist}
                              onInspectBook={onInspectBook}
                              onAddToCart={onAddToCart}
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Shelf 2: New Arrivals & Bundle Deals (Continuous Slow Carousel) */}
            {newLoopBooks.length > 0 && (
              <div
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setIsNewHovered(true);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setIsNewHovered(false);
                }}
              >
                <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-3 border-b-2 border-gold-500">
                  <div>
                    <p className="text-xs font-bold text-royal-700 mb-1">Fresh Stock</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
                      New Arrivals &amp; Deal Bundles
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsNewPaused((p) => !p)}
                        aria-label={isNewPaused ? 'Resume new arrivals rotation' : 'Pause new arrivals rotation'}
                        className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {isNewPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewDir('left');
                          setIsNewPaused(false);
                        }}
                        aria-label="Rotate new arrivals left"
                        className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          newDir === 'left'
                            ? 'border-royal-700 bg-royal-700 text-white'
                            : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewDir('right');
                          setIsNewPaused(false);
                        }}
                        aria-label="Rotate new arrivals right"
                        className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          newDir === 'right'
                            ? 'border-royal-700 bg-royal-700 text-white'
                            : 'border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onShelfTabChange('new_arrivals');
                        setShowFullGrid(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-royal-700 hover:text-ink-950 whitespace-nowrap cursor-pointer"
                    >
                      <span>View New Arrivals</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
                  <div
                    className={`naimal-cards-marquee-track ${
                      newDir === 'right' ? 'naimal-cards-marquee-reverse' : ''
                    } ${isNewPaused || isNewHovered ? 'naimal-cards-marquee-paused' : ''}`}
                    style={
                      {
                        '--cards-marquee-duration': `${Math.max(50, newLoopBooks.length * 4.5)}s`,
                      } as React.CSSProperties
                    }
                  >
                    {[0, 1].map((copyIdx) => (
                      <div
                        key={copyIdx}
                        aria-hidden={copyIdx === 1}
                        className="flex flex-nowrap shrink-0 gap-4 sm:gap-5 pr-4 sm:pr-5"
                      >
                        {newLoopBooks.map((book, idx) => (
                          <div
                            key={`new-${copyIdx}-${book.id}-${idx}`}
                            className="w-[215px] sm:w-[235px] shrink-0"
                          >
                            <BookShopCard
                              book={book}
                              saved={wishlistIds.includes(book.id)}
                              isHighlighted={false}
                              index={idx}
                              prefersReducedMotion={prefersReducedMotion}
                              disableScrollAnim
                              onToggleWishlist={onToggleWishlist}
                              onInspectBook={onInspectBook}
                              onAddToCart={onAddToCart}
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Shop by Author Circular Medallions (Auto-Animating Spotlight) */}
        <div
          id="authors"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsAuthorPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsAuthorPaused(false);
          }}
          className="mt-16 pt-12 border-t border-slate-200"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold text-royal-700 mb-1">Browse by Writer</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
                Shop by Author
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Click any featured author or scholar to filter their available titles.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {FEATURED_AUTHORS.map((author, index) => {
              const initials = author.name
                .split(' ')
                .filter((w) => w.length > 2)
                .slice(0, 2)
                .map((w) => w[0])
                .join('');
              const isBlue = index % 2 === 0;
              const isActive = index === activeAuthorIdx;

              return (
                <motion.button
                  key={author.name}
                  type="button"
                  onClick={() => handleAuthorFilter(author.name)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          y: isActive ? -6 : 0,
                          scale: isActive ? 1.04 : 1,
                        }
                  }
                  whileHover={prefersReducedMotion ? undefined : { y: -6, scale: 1.05 }}
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 20,
                    delay: index * 0.04,
                  }}
                  className={`group flex flex-col items-center text-center p-3 rounded-xl border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-surface-elevated border-royal-700 card-3d-surface-active ring-2 ring-gold-400/70'
                      : 'border-transparent hover:bg-surface-soft'
                  }`}
                >
                  <motion.div
                    animate={
                      prefersReducedMotion || !isActive
                        ? { scale: 1, rotate: 0 }
                        : { scale: 1.08, rotate: [0, -4, 4, 0] }
                    }
                    transition={{ duration: 0.5 }}
                    className={`w-16 h-16 rounded-full flex items-center justify-center font-display text-lg font-bold border-2 ${
                      isBlue
                        ? 'bg-royal-700 text-white border-ink-950'
                        : 'bg-ink-950 text-gold-400 border-royal-700'
                    }`}
                  >
                    {initials}
                  </motion.div>
                  <p className="mt-3 text-xs font-bold text-ink-950 group-hover:text-royal-700 line-clamp-2">
                    {author.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 truncate max-w-full">
                    {author.specialty}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
