import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  onToggleWishlist,
  onInspectBook,
  onAddToCart,
}: {
  book: BookItem;
  saved: boolean;
  isHighlighted: boolean;
  index: number;
  prefersReducedMotion: boolean | null;
  onToggleWishlist: (id: string) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
}) {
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
      className={`group bg-surface-elevated rounded-xl overflow-hidden flex flex-col justify-between border transition-shadow duration-200 ${
        isHighlighted
          ? 'border-ink-950 card-3d-surface-active ring-2 ring-gold-400/75'
          : 'border-royal-700/35 card-3d-surface hover:border-ink-950'
      }`}
    >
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
    </motion.article>
  );
}

function BookShopCard({
  book,
  saved,
  isHighlighted,
  index,
  prefersReducedMotion,
  onToggleWishlist,
  onInspectBook,
  onAddToCart,
}: {
  book: BookItem;
  saved: boolean;
  isHighlighted: boolean;
  index: number;
  prefersReducedMotion: boolean | null;
  onToggleWishlist: (id: string) => void;
  onInspectBook: (book: BookItem) => void;
  onAddToCart: (book: BookItem) => void;
}) {
  const discountPct =
    book.originalPricePkr && book.originalPricePkr > book.pricePkr
      ? Math.round(((book.originalPricePkr - book.pricePkr) / book.originalPricePkr) * 100)
      : 0;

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
      className={`group bg-surface-elevated rounded-xl p-4 flex flex-col justify-between border transition-shadow duration-200 h-full ${
        isHighlighted
          ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/75'
          : 'border-blue-200/80 card-3d-surface hover:border-ink-950'
      }`}
    >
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
  const [isNovelsPaused, setIsNovelsPaused] = useState(false);
  const [isAcademicPaused, setIsAcademicPaused] = useState(false);
  const [isNewPaused, setIsNewPaused] = useState(false);
  const [isGridPaused, setIsGridPaused] = useState(false);
  const [isAuthorPaused, setIsAuthorPaused] = useState(false);

  const [activeFeaturedIdx, setActiveFeaturedIdx] = useState(0);
  const [activeNovelIdx, setActiveNovelIdx] = useState(0);
  const [activeAcademicIdx, setActiveAcademicIdx] = useState(0);
  const [activeNewIdx, setActiveNewIdx] = useState(0);
  const [activeGridIdx, setActiveGridIdx] = useState(0);
  const [activeAuthorIdx, setActiveAuthorIdx] = useState(0);

  const featuredSliderRef = useRef<HTMLDivElement | null>(null);
  const novelsSliderRef = useRef<HTMLDivElement | null>(null);
  const academicSliderRef = useRef<HTMLDivElement | null>(null);
  const newSliderRef = useRef<HTMLDivElement | null>(null);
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

  const getCardStride = (el: HTMLDivElement): number => {
    const children = el.children;
    if (children.length >= 2) {
      const first = children[0] as HTMLElement;
      const second = children[1] as HTMLElement;
      const diff = second.offsetLeft - first.offsetLeft;
      if (diff > 40) return diff;
    }
    if (children.length >= 1) {
      const first = children[0] as HTMLElement;
      if (first.offsetWidth > 40) return first.offsetWidth + 16;
    }
    return 240;
  };

  const advanceCarousel = (el: HTMLDivElement | null) => {
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 10) return;
    const stride = getCardStride(el);
    if (el.scrollLeft >= maxScroll - Math.min(24, stride * 0.15)) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      const nextLeft = Math.min(maxScroll, el.scrollLeft + stride);
      el.scrollTo({ left: nextLeft, behavior: 'smooth' });
    }
  };

  // Auto-slide & spotlight: SHOP OUR FEATURED BOOKS
  useEffect(() => {
    if (!inView || isFeaturedPaused || featuredCarouselBooks.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveFeaturedIdx((prev) => (prev + 1) % featuredCarouselBooks.length);
      advanceCarousel(featuredSliderRef.current);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [inView, isFeaturedPaused, featuredCarouselBooks.length]);

  // Auto-slide & spotlight: SHOP OUR BESTSELLING NOVELS
  useEffect(() => {
    if (!inView || isNovelsPaused || novelsCarouselBooks.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveNovelIdx((prev) => (prev + 1) % novelsCarouselBooks.length);
      advanceCarousel(novelsSliderRef.current);
    }, 3100);
    return () => window.clearInterval(timer);
  }, [inView, isNovelsPaused, novelsCarouselBooks.length]);

  // Auto-slide & spotlight: Academic, Law & Cambridge Shelf
  useEffect(() => {
    if (!inView || isAcademicPaused || isFilteredMode || academicBooks.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveAcademicIdx((prev) => (prev + 1) % academicBooks.length);
      advanceCarousel(academicSliderRef.current);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [inView, isAcademicPaused, isFilteredMode, academicBooks.length]);

  // Auto-slide & spotlight: New Arrivals & Deal Bundles Shelf
  useEffect(() => {
    if (!inView || isNewPaused || isFilteredMode || newArrivalBooks.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveNewIdx((prev) => (prev + 1) % newArrivalBooks.length);
      advanceCarousel(newSliderRef.current);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [inView, isNewPaused, isFilteredMode, newArrivalBooks.length]);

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

  const scrollHorizontalShelf = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right'
  ) => {
    const el = ref.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const stride = getCardStride(el);
    if (direction === 'right') {
      if (el.scrollLeft >= maxScroll - 16) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: Math.min(maxScroll, el.scrollLeft + stride), behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 16) {
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: Math.max(0, el.scrollLeft - stride), behavior: 'smooth' });
      }
    }
  };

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
        {/* SHOP OUR FEATURED BOOKS — Auto-Sliding 6-Card Horizontal Carousel */}
        <div
          className="mb-14"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsFeaturedPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsFeaturedPaused(false);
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
                aria-label={isFeaturedPaused ? 'Resume featured books animation' : 'Pause featured books animation'}
                className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isFeaturedPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => scrollHorizontalShelf(featuredSliderRef, 'left')}
                aria-label="Scroll featured books left"
                className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollHorizontalShelf(featuredSliderRef, 'right')}
                aria-label="Scroll featured books right"
                className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={featuredSliderRef}
            className="relative perspective-3d flex gap-4 overflow-x-auto pt-2 pb-4 snap-x snap-proximity"
          >
            {featuredCarouselBooks.map((book, idx) => (
              <div
                key={book.id}
                className="w-[210px] sm:w-[215px] lg:w-[calc((100%-80px)/6)] min-w-[196px] shrink-0 snap-start"
              >
                <FeaturedReplicaCard
                  book={book}
                  saved={wishlistIds.includes(book.id)}
                  isHighlighted={idx === activeFeaturedIdx}
                  index={idx}
                  prefersReducedMotion={prefersReducedMotion}
                  onToggleWishlist={onToggleWishlist}
                  onInspectBook={onInspectBook}
                  onAddToCart={onAddToCart}
                />
              </div>
            ))}
          </div>
        </div>

        {/* SHOP OUR BESTSELLING NOVELS — Matching Auto-Sliding 6-Card Horizontal Carousel */}
        {novelsCarouselBooks.length > 0 && (
          <div
            className="mb-14"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsNovelsPaused(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsNovelsPaused(false);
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
                      ? 'Resume novels slider animation'
                      : 'Pause novels slider animation'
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
                  onClick={() => scrollHorizontalShelf(novelsSliderRef, 'left')}
                  aria-label="Scroll novels left"
                  className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollHorizontalShelf(novelsSliderRef, 'right')}
                  aria-label="Scroll novels right"
                  className="w-9 h-9 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={novelsSliderRef}
              className="relative perspective-3d flex gap-4 overflow-x-auto pt-2 pb-4 snap-x snap-proximity"
            >
              {novelsCarouselBooks.map((book, idx) => (
                <div
                  key={book.id}
                  className="w-[210px] sm:w-[215px] lg:w-[calc((100%-80px)/6)] min-w-[196px] shrink-0 snap-start"
                >
                  <FeaturedReplicaCard
                    book={book}
                    saved={wishlistIds.includes(book.id)}
                    isHighlighted={idx === activeNovelIdx % novelsCarouselBooks.length}
                    index={idx}
                    prefersReducedMotion={prefersReducedMotion}
                    onToggleWishlist={onToggleWishlist}
                    onInspectBook={onInspectBook}
                    onAddToCart={onAddToCart}
                  />
                </div>
              ))}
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
            {/* Shelf 1: Cambridge O/A Level, Law & University Editions (Auto-Sliding Carousel) */}
            <div
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setIsAcademicPaused(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setIsAcademicPaused(false);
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
                      aria-label={isAcademicPaused ? 'Resume academic shelf slider' : 'Pause academic shelf slider'}
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {isAcademicPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollHorizontalShelf(academicSliderRef, 'left')}
                      aria-label="Scroll academic textbooks left"
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollHorizontalShelf(academicSliderRef, 'right')}
                      aria-label="Scroll academic textbooks right"
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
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

              <div
                ref={academicSliderRef}
                className="relative perspective-3d flex gap-4 sm:gap-5 overflow-x-auto pt-2 pb-4 snap-x snap-proximity"
              >
                {academicBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="w-[215px] sm:w-[235px] lg:w-[calc((100%-80px)/5)] min-w-[205px] shrink-0 snap-start"
                  >
                    <BookShopCard
                      book={book}
                      saved={wishlistIds.includes(book.id)}
                      isHighlighted={idx === activeAcademicIdx}
                      index={idx}
                      prefersReducedMotion={prefersReducedMotion}
                      onToggleWishlist={onToggleWishlist}
                      onInspectBook={onInspectBook}
                      onAddToCart={onAddToCart}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Shelf 2: New Arrivals & Bundle Deals (Auto-Sliding Carousel) */}
            <div
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setIsNewPaused(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setIsNewPaused(false);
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
                      aria-label={isNewPaused ? 'Resume new arrivals slider' : 'Pause new arrivals slider'}
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {isNewPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollHorizontalShelf(newSliderRef, 'left')}
                      aria-label="Scroll new arrivals left"
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollHorizontalShelf(newSliderRef, 'right')}
                      aria-label="Scroll new arrivals right"
                      className="w-8 h-8 rounded-full border border-blue-200 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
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

              <div
                ref={newSliderRef}
                className="relative perspective-3d flex gap-4 sm:gap-5 overflow-x-auto pt-2 pb-4 snap-x snap-proximity"
              >
                {newArrivalBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="w-[215px] sm:w-[235px] lg:w-[calc((100%-80px)/5)] min-w-[205px] shrink-0 snap-start"
                  >
                    <BookShopCard
                      book={book}
                      saved={wishlistIds.includes(book.id)}
                      isHighlighted={idx === activeNewIdx}
                      index={idx}
                      prefersReducedMotion={prefersReducedMotion}
                      onToggleWishlist={onToggleWishlist}
                      onInspectBook={onInspectBook}
                      onAddToCart={onAddToCart}
                    />
                  </div>
                ))}
              </div>
            </div>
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
