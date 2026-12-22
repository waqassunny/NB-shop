import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  Heart,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { AvailabilityStatus, BookItem, StorePage } from '../types/books';
import { BookCover } from './BookCover';

interface DepartmentPageViewProps {
  page: Exclude<StorePage, 'home' | 'admin' | 'stationery'>;
  searchQuery: string;
  wishlistIds: string[];
  onNavigatePage: (page: StorePage) => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: BookItem) => void;
  onInspectBook: (book: BookItem) => void;
  onOpenBulkQuote: () => void;
}

interface PageThemeConfig {
  title: string;
  kicker: string;
  description: string;
  bulkHeadline: string;
  bulkNote: string;
  highlights: string[];
  filters: { id: string; label: string }[];
}

const PAGE_CONFIGS: Record<Exclude<StorePage, 'home' | 'admin' | 'stationery'>, PageThemeConfig> = {
  children: {
    title: 'Children Books',
    kicker: 'Early Readers, Picture Books, Junior STEM & Illustrated Classics',
    description:
      'Inspire lifelong curiosity with age-appropriate phonics readers, colorful visual encyclopedias, Cambridge primary activity books, and collector hardcover story sets.',
    bulkHeadline: 'Supplying Primary Schools & Junior Libraries?',
    bulkNote:
      'Order classroom reading corners, graded phonics sets, and illustrated library boxes with special school pricing.',
    highlights: ['Ages 3–13 Curated Range', 'Durable Hardcover Editions', 'School Library Sets'],
    filters: [
      { id: 'all', label: 'All Children Titles' },
      { id: '3-6', label: 'Ages 3–6' },
      { id: '6-10', label: 'Ages 6–10' },
      { id: '10-13', label: 'Ages 10–13 & STEM' },
    ],
  },
  olevel: {
    title: 'O Level Books',
    kicker: 'Cambridge Assessment International Education · O Level & IGCSE',
    description:
      'Endorsed Cambridge O Level and IGCSE coursebooks, ATP workbooks, and topic-wise past-paper companions across Mathematics, Physics, Chemistry, Computer Science, English, and Accounting.',
    bulkHeadline: 'Equipping an O Level Campus or Academy?',
    bulkNote:
      'Pre-semester textbook bundles with verified syllabus codes (4024, 5054, 5070, 2210, 7707) and campus-wide dispatch.',
    highlights: ['2025–2026 Syllabus Codes', '100% Original Cambridge Editions', 'Bulk Campus Bundles'],
    filters: [
      { id: 'all', label: 'All O Level Subjects' },
      { id: 'science', label: 'Sciences (5054 / 5070)' },
      { id: 'math-cs', label: 'Maths & CS (4024 / 2210)' },
      { id: 'commerce-eng', label: 'English, Pak Studies & Accounting' },
    ],
  },
  alevel: {
    title: 'A Level Books',
    kicker: 'Cambridge International AS & A Level · Advanced Pre-University',
    description:
      'Authoritative AS & A Level coursebooks covering Pure Mathematics, Physics, Chemistry, Biology, Economics, and Higher Secondary Science with worked examples and practical exam support.',
    bulkHeadline: 'College & Sixth-Form Bulk Supply',
    bulkNote:
      'Lock in pre-term pricing for A Level student cohorts, science laboratories, and college reference libraries.',
    highlights: ['AS & A2 Complete Coverage', 'Endorsed International Authors', 'Lab & Exam Prep'],
    filters: [
      { id: 'all', label: 'All A Level Subjects' },
      { id: 'stem', label: 'Maths & Sciences (9700–9709)' },
      { id: 'econ', label: 'Economics & Humanities' },
    ],
  },
  university: {
    title: 'University Books',
    kicker: 'Law, Business, Computer Science, Economics, Medicine & Research',
    description:
      'Undergraduate, postgraduate, and professional editions from Oxford, MIT Press, McGraw-Hill, Sweet & Maxwell, Pearson, and Routledge for universities, law chambers, and corporate teams.',
    bulkHeadline: 'University Library & Faculty Procurement',
    bulkNote:
      'Formal quotations within 24 hours, ISBN verification, and direct publisher sourcing for imported academic monographs.',
    highlights: ['Law, CS, MBA & Medical', 'Imported Global Presses', 'Formal PO & Tax Invoices'],
    filters: [
      { id: 'all', label: 'All University Divisions' },
      { id: 'law', label: 'Law & Jurisprudence' },
      { id: 'biz', label: 'Business & Economics' },
      { id: 'cs', label: 'Computer Science & Maths' },
      { id: 'pro', label: 'Medical, Research & Reference' },
    ],
  },
  medical: {
    title: 'Medical & Nursing Books',
    kicker: 'MBBS, BDS, BSN Nursing, Pharmacology, Anatomy & Clinical Practice',
    description:
      'Authentic international medical and nursing textbooks from Elsevier, McGraw-Hill Medical, and Wolters Kluwer covering Gross Anatomy, Physiology, Pathology, Pharmacology, Fundamentals of Nursing, and Medical-Surgical Nursing.',
    bulkHeadline: 'Supplying Medical Colleges & Nursing Institutes?',
    bulkNote:
      'Order complete MBBS cohort packs, BSN/RN nursing skill manuals, and hospital teaching-ward reference libraries with institutional bulk pricing.',
    highlights: ['MBBS & BSN Verified Editions', 'Clinical & NCLEX Prep', 'Hospital & College Supply'],
    filters: [
      { id: 'all', label: 'All Medical & Nursing' },
      { id: 'nursing', label: 'BSN & Nursing Care' },
      { id: 'clinical', label: 'Clinical Medicine & MBBS' },
      { id: 'preclinical', label: 'Anatomy, Physiology & Pharma' },
    ],
  },
  novels: {
    title: 'Novels & Literary Fiction',
    kicker: 'World Bestsellers, Literary Classics, Contemporary & Pakistani Fiction',
    description:
      'Explore bestselling contemporary novels, Pulitzer and international classics, Penguin & Oxford Collector editions, and acclaimed South Asian fiction curated for personal bookshelves and reading clubs.',
    bulkHeadline: 'Curating a School, College or Community Reading Club?',
    bulkNote:
      'Request boxed novel sets, reading-corner assortments, and bulk library paperbacks & collector hardcovers at special reader-club pricing.',
    highlights: ['100% Original Paperbacks & Hardcovers', 'Global Bestsellers & Classics', 'Collector Gift Editions'],
    filters: [
      { id: 'all', label: 'All Novels & Fiction' },
      { id: 'bestsellers', label: 'Contemporary Bestsellers' },
      { id: 'classics', label: 'World Literary Classics' },
      { id: 'regional', label: 'Pakistani & Regional Fiction' },
    ],
  },
};

const OTHER_PAGES: { id: StorePage; label: string; sub: string }[] = [
  { id: 'home', label: 'Home Storefront', sub: 'All shelves & featured highlights' },
  { id: 'children', label: 'Children Books', sub: 'Storybooks, phonics & junior STEM' },
  { id: 'olevel', label: 'O Level Books', sub: 'Cambridge 4024, 5054, 5070, 2210' },
  { id: 'alevel', label: 'A Level Books', sub: 'AS & A2 Sciences, Maths & Econ' },
  { id: 'university', label: 'University Books', sub: 'Law, CS, MBA & Research' },
  { id: 'medical', label: 'Medical & Nursing', sub: 'MBBS, BSN Nursing, Anatomy & Pharma' },
  { id: 'novels', label: 'Novels & Fiction', sub: 'Bestsellers, classics & Urdu/English novels' },
  { id: 'stationery', label: 'Office Stationery', sub: 'Corporate paper, files, pens & B2B' },
];

export function DepartmentPageView({
  page,
  searchQuery,
  wishlistIds,
  onNavigatePage,
  onToggleWishlist,
  onAddToCart,
  onInspectBook,
  onOpenBulkQuote,
}: DepartmentPageViewProps) {
  const { books: catalogBooks } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const [subFilter, setSubFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityStatus>('All');
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const config = PAGE_CONFIGS[page];

  useEffect(() => {
    setSubFilter('all');
    setAvailabilityFilter('All');
    setActiveCardIdx(0);
  }, [page]);

  const pageBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogBooks.filter((book) => {
      if (book.studyLevel !== page) return false;

      if (availabilityFilter !== 'All' && book.availability !== availabilityFilter) {
        return false;
      }

      if (q) {
        const matchesQ =
          book.title.toLowerCase().includes(q) ||
          book.author.toLowerCase().includes(q) ||
          book.publisher.toLowerCase().includes(q) ||
          book.isbn.toLowerCase().includes(q) ||
          book.category.toLowerCase().includes(q);
        if (!matchesQ) return false;
      }

      if (subFilter === 'all') return true;

      if (page === 'children') {
        if (subFilter === '3-6') return book.ageRange?.includes('3–6');
        if (subFilter === '6-10') {
          return book.ageRange?.includes('6–9') || book.ageRange?.includes('7–10');
        }
        if (subFilter === '10-13') return book.ageRange?.includes('10–13');
      }

      if (page === 'olevel') {
        const t = book.title.toLowerCase();
        if (subFilter === 'science') {
          return t.includes('physics') || t.includes('chemistry') || t.includes('science stage');
        }
        if (subFilter === 'math-cs') {
          return t.includes('math') || t.includes('computer science');
        }
        if (subFilter === 'commerce-eng') {
          return (
            t.includes('english') ||
            t.includes('accounting') ||
            t.includes('pakistan')
          );
        }
      }

      if (page === 'alevel') {
        const t = book.title.toLowerCase();
        if (subFilter === 'stem') {
          return (
            t.includes('math') ||
            t.includes('physics') ||
            t.includes('chemistry') ||
            t.includes('biology')
          );
        }
        if (subFilter === 'econ') {
          return t.includes('economics') || t.includes('business');
        }
      }

      if (page === 'university') {
        if (subFilter === 'law') return book.category === 'Law Books';
        if (subFilter === 'biz') {
          return (
            book.category === 'Business and Management Books' ||
            book.title.toLowerCase().includes('macroeconomic')
          );
        }
        if (subFilter === 'cs') {
          return (
            book.category === 'Computer Science and IT Books' ||
            book.title.toLowerCase().includes('calculus')
          );
        }
        if (subFilter === 'pro') {
          return (
            book.category === 'Professional and International Publications' ||
            book.category === 'General Knowledge and Reference Books' ||
            book.category === 'University and Academic Books' ||
            book.category === 'Fiction and Non-Fiction'
          );
        }
      }

      if (page === 'medical') {
        const t = `${book.title} ${book.synopsis}`.toLowerCase();
        if (subFilter === 'nursing') {
          return t.includes('nursing') || book.id.includes('nurse');
        }
        if (subFilter === 'clinical') {
          return (
            t.includes('clinical') ||
            t.includes('pathology') ||
            t.includes('examination') ||
            t.includes('medical-surgical')
          );
        }
        if (subFilter === 'preclinical') {
          return (
            t.includes('anatomy') ||
            t.includes('physiology') ||
            t.includes('pharmacology') ||
            t.includes('pathology')
          );
        }
      }

      if (page === 'novels') {
        const t = `${book.title} ${book.author} ${book.publisher}`.toLowerCase();
        if (subFilter === 'bestsellers') {
          return (
            t.includes('kite runner') ||
            t.includes('forty rules') ||
            t.includes('alchemist')
          );
        }
        if (subFilter === 'classics') {
          return (
            t.includes('1984') ||
            t.includes('pride and prejudice') ||
            t.includes('mockingbird')
          );
        }
        if (subFilter === 'regional') {
          return (
            t.includes('peer-e-kamil') ||
            t.includes('silk road') ||
            t.includes('umera') ||
            t.includes('zainab')
          );
        }
      }

      return true;
    });
  }, [catalogBooks, page, subFilter, availabilityFilter, searchQuery]);

  const showcaseBooks = useMemo(
    () => catalogBooks.filter((b) => b.studyLevel === page).slice(0, 3),
    [catalogBooks, page]
  );

  useEffect(() => {
    if (isPaused || pageBooks.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveCardIdx((prev) => (prev + 1) % pageBooks.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPaused, pageBooks.length]);

  return (
    <div className="bg-surface-canvas min-h-[75vh]">
      {/* Department Page Hero Banner with 3D Floating Hardcover Stack */}
      <section className="bg-gradient-to-br from-ink-950 via-navy-900 to-royal-700 text-white border-b border-navy-800">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <button
              type="button"
              onClick={() => onNavigatePage('home')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-gold-400 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home Storefront</span>
            </button>

            <span className="font-mono text-xs text-slate-300">
              {pageBooks.length} Verified Titles Available
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              key={page}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-7"
            >
              <p className="text-xs sm:text-sm font-bold text-gold-400 mb-2">
                {config.kicker}
              </p>
              <h1
                className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {config.title}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                {config.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-medium text-blue-100">
                {config.highlights.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#department-catalog"
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-gold-400 hover:bg-gold-500 text-ink-950 text-sm font-bold transition-transform hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Browse {config.title}</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenBulkQuote}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-gold-400" aria-hidden="true" />
                  <span>Request Institutional Quote</span>
                </button>
              </div>
            </motion.div>

            {/* Right 3D Floating Book Showcase */}
            <div className="lg:col-span-5 flex items-center justify-center perspective-3d py-4">
              <div className="relative flex items-center justify-center h-[260px] sm:h-[290px] w-full max-w-[400px]">
                {showcaseBooks.map((book, idx) => {
                  const rotateDeg = idx === 0 ? -12 : idx === 2 ? 12 : 0;
                  const translateX = idx === 0 ? -82 : idx === 2 ? 82 : 0;
                  const translateY = idx === 1 ? -10 : 12;
                  const zIndex = idx === 1 ? 30 : 20;
                  const scale = idx === 1 ? 1.05 : 0.88;

                  return (
                    <motion.button
                      key={book.id}
                      type="button"
                      onClick={() => onInspectBook(book)}
                      aria-label={`Inspect ${book.title}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1, x: translateX, y: translateY, rotate: rotateDeg, scale }
                          : {
                              opacity: 1,
                              x: translateX,
                              y: [translateY, translateY - 8, translateY],
                              rotate: rotateDeg,
                              scale,
                            }
                      }
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { scale: scale + 0.08, y: translateY - 12, zIndex: 40 }
                      }
                      transition={{
                        y: {
                          duration: 3 + idx * 0.5,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        },
                        default: { type: 'spring', stiffness: 220, damping: 20 },
                      }}
                      style={{ zIndex }}
                      className="absolute w-36 sm:w-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-gold-400"
                    >
                      <BookCover book={book} active3D={idx === 1} />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Grid & Subject Sub-Filters */}
      <section id="department-catalog" className="py-12 lg:py-14">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-surface-card border border-slate-200/90 rounded-2xl p-4 sm:p-5 mb-8 card-3d-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {config.filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSubFilter(f.id)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    subFilter === f.id
                      ? 'bg-royal-700 text-white shadow-sm'
                      : 'bg-surface-soft text-ink-950 hover:bg-gold-400 hover:text-ink-950'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <select
                value={availabilityFilter}
                onChange={(e) =>
                  setAvailabilityFilter(e.target.value as 'All' | AvailabilityStatus)
                }
                aria-label="Filter by availability"
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-surface-elevated border border-slate-200 rounded-lg text-ink-950"
              >
                <option value="All">All Stock</option>
                <option value="In Stock">In Stock</option>
                <option value="Bulk Available">Bulk Available</option>
                <option value="On Order">On Order</option>
              </select>

              {subFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setSubFilter('all');
                    setAvailabilityFilter('All');
                  }}
                  className="text-xs font-bold text-royal-700 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {pageBooks.length === 0 ? (
            <div className="bg-surface-card border border-slate-200 rounded-2xl p-12 text-center card-3d-surface">
              <h2 className="font-display text-2xl font-bold text-ink-950">
                No matching titles in {config.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Try clearing your search or switching subject filter above.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubFilter('all');
                  setAvailabilityFilter('All');
                }}
                className="mt-5 px-5 py-2.5 rounded-lg bg-ink-950 text-white text-xs font-bold cursor-pointer"
              >
                Show All {config.title}
              </button>
            </div>
          ) : (
            <div
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setIsPaused(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setIsPaused(false);
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 perspective-3d"
            >
              {pageBooks.map((book, idx) => {
                const saved = wishlistIds.includes(book.id);
                const isActive = idx === activeCardIdx % pageBooks.length;
                const discountPct =
                  book.originalPricePkr && book.originalPricePkr > book.pricePkr
                    ? Math.round(
                        ((book.originalPricePkr - book.pricePkr) / book.originalPricePkr) * 100
                      )
                    : 0;

                return (
                  <motion.article
                    key={book.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            y: isActive ? -6 : 0,
                            scale: isActive ? 1.02 : 1,
                          }
                    }
                    whileHover={
                      prefersReducedMotion
                        ? undefined
                        : { y: -8, scale: 1.025, rotateX: 2, rotateY: -2 }
                    }
                    transition={{
                      type: 'spring',
                      stiffness: 240,
                      damping: 22,
                      delay: Math.min(idx * 0.04, 0.2),
                    }}
                    className={`group bg-surface-elevated rounded-2xl border p-5 flex flex-col justify-between transition-shadow ${
                      isActive
                        ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/80'
                        : 'border-slate-200/90 card-3d-surface hover:border-ink-950'
                    }`}
                  >
                    <div>
                      <div className="relative bg-surface-soft rounded-xl p-4 mb-4 flex items-center justify-center">
                        {discountPct > 0 && (
                          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 text-[10px] font-bold bg-gold-400 text-ink-950 rounded-full font-mono">
                            Save {discountPct}%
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
                          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 inline-flex items-center justify-center rounded-full bg-surface-elevated border border-slate-200 text-slate-600 hover:border-ink-950 transition-colors cursor-pointer"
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
                          aria-label={`Inspect ${book.title}`}
                          className="w-36 cursor-pointer"
                        >
                          <BookCover book={book} active3D={isActive} />
                        </button>
                      </div>

                      <p className="text-[11px] font-semibold text-royal-700 truncate">
                        {book.ageRange ? book.ageRange : book.category} · {book.availability}
                      </p>

                      <h3 className="mt-1 font-display text-base font-bold text-ink-950 leading-snug line-clamp-2 min-h-[2.75rem]">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 truncate">
                        {book.author} · {book.publisher}
                      </p>

                      <div className="mt-2.5 flex items-center gap-1 text-xs">
                        <div className="flex items-center text-gold-400" aria-hidden="true">
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className="w-3.5 h-3.5 fill-gold-400 text-gold-400"
                            />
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

                    <div className="mt-4 pt-3 border-t border-slate-200/75 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-base font-extrabold text-royal-700">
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
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-ink-950 text-gold-400 hover:bg-royal-700 hover:text-white'
                              : 'bg-royal-700 hover:bg-ink-950 text-white'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add to Bag</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectBook(book)}
                          aria-label={`Details for ${book.title}`}
                          className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-surface-soft hover:bg-ink-950 hover:text-gold-400 text-ink-950 transition-colors cursor-pointer shrink-0"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Department Bulk Supply Card */}
          <div className="mt-12 bg-ink-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 card-3d-surface">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-gold-400 mb-1.5 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Institutional &amp; Bulk Supply</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {config.bulkHeadline}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">{config.bulkNote}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenBulkQuote}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-gold-400 hover:bg-gold-500 text-ink-950 text-sm font-bold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Request Bulk Quotation</span>
              </button>
            </div>
          </div>

          {/* Switch to Other Book Pages */}
          <div className="mt-12">
            <h3 className="font-display text-xl font-bold text-ink-950 mb-4">
              Explore Other Book Pages
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {OTHER_PAGES.filter((p) => p.id !== page).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigatePage(item.id)}
                  className="text-left bg-surface-elevated hover:bg-royal-700 hover:text-white border border-slate-200 rounded-xl p-4 card-3d-surface transition-all duration-200 hover:-translate-y-1 flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div>
                    <p className="font-display text-base font-bold text-ink-950 group-hover:text-gold-400">
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-600 group-hover:text-blue-100 mt-0.5">
                      {item.sub}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-royal-700 group-hover:text-gold-400 shrink-0"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
