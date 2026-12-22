import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { BULK_IMAGE, HERO_IMAGE } from '../data/catalog';
import { useInViewport } from '../hooks/useInViewport';
import { BookItem, StorePage } from '../types/books';
import { BookCover } from './BookCover';

interface HeroSectionProps {
  onOpenBulkQuote: () => void;
  onNavigatePage: (page: StorePage) => void;
  onInspectBook: (book: BookItem) => void;
}

const PROMO_SLIDES = [
  {
    kicker: 'Your Trusted Partner for All Your Book Requirements',
    title: 'Discover the World of Books with Naimal Book Shop.',
    subtitle:
      'Your One-Stop Destination for Children Books, Cambridge O & A Level Syllabi, University Textbooks, and Institutional Bulk Supply.',
    image: HERO_IMAGE,
    imageAlt: 'Naimal Book Shop shelves with law, computer science, and Cambridge books',
    primaryLabel: 'Explore Books',
    primaryHref: '#books',
  },
  {
    kicker: 'Institutional & Academic Term Supply 2026',
    title: 'Special Bulk Pricing for Schools, Universities & Libraries.',
    subtitle:
      'Up to 28% institutional savings on Cambridge O & A Level sets, Law volumes, Engineering textbooks, and curated library collections.',
    image: BULK_IMAGE,
    imageAlt: 'Bulk book cartons prepared for school, university, and library distribution',
    primaryLabel: 'Browse Catalog',
    primaryHref: '#books',
  },
];

const TRUST_STRIP = [
  {
    icon: ShieldCheck,
    title: '100% Original Books',
    desc: 'Verified local & international publisher editions',
  },
  {
    icon: Truck,
    title: 'Nationwide COD Delivery',
    desc: 'Fast 3–5 business day dispatch across Pakistan',
  },
  {
    icon: BookOpen,
    title: '12+ Book Divisions',
    desc: 'Medical, Nursing, Novels, O/A Level, Law & University',
  },
  {
    icon: CheckCircle2,
    title: 'Institutional Bulk Desk',
    desc: 'Formal quotations within 24 hours for campuses',
  },
];

const DEPARTMENT_PORTALS: { id: Exclude<StorePage, 'home'>; title: string; subtitle: string; count: string }[] = [
  {
    id: 'children',
    title: 'Children Books',
    subtitle: 'Storybooks, Phonics & STEM Ages 3–13',
    count: '6+ Titles',
  },
  {
    id: 'olevel',
    title: 'O Level Books',
    subtitle: 'Cambridge 4024, 5054, 5070, 2210 & IGCSE',
    count: '7+ Titles',
  },
  {
    id: 'alevel',
    title: 'A Level Books',
    subtitle: 'AS & A2 Maths, Physics, Chemistry & Econ',
    count: '6+ Titles',
  },
  {
    id: 'university',
    title: 'University Books',
    subtitle: 'Law, Business, Computer Science & Research',
    count: '11+ Titles',
  },
  {
    id: 'medical',
    title: 'Medical & Nursing',
    subtitle: 'MBBS, BSN Nursing, Anatomy & Pharma',
    count: '8+ Titles',
  },
  {
    id: 'novels',
    title: 'Novels & Fiction',
    subtitle: 'World Bestsellers, Classics & Literary Fiction',
    count: '8+ Titles',
  },
];

const HERO_3D_IDS = ['bk-child-wonder', 'bk-olevel-math', 'bk-law-constitutional'];

export function HeroSection({
  onOpenBulkQuote,
  onNavigatePage,
  onInspectBook,
}: HeroSectionProps) {
  const { books: catalogBooks } = useCatalog();
  const hero3DBooks = HERO_3D_IDS.map((id) => catalogBooks.find((b) => b.id === id)).filter(
    (b): b is BookItem => Boolean(b)
  );
  const prefersReducedMotion = useReducedMotion();
  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('300px');
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTrustIdx, setActiveTrustIdx] = useState(0);
  const [activePortalIdx, setActivePortalIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTrustPaused, setIsTrustPaused] = useState(false);
  const [isPortalPaused, setIsPortalPaused] = useState(false);
  const [imgErrorMap, setImgErrorMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!inView || isPaused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [inView, isPaused]);

  useEffect(() => {
    if (!inView || isTrustPaused) return;
    const timer = window.setInterval(() => {
      setActiveTrustIdx((prev) => (prev + 1) % TRUST_STRIP.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, isTrustPaused]);

  useEffect(() => {
    if (!inView || isPortalPaused) return;
    const timer = window.setInterval(() => {
      setActivePortalIdx((prev) => (prev + 1) % DEPARTMENT_PORTALS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [inView, isPortalPaused]);

  const slide = PROMO_SLIDES[slideIdx];
  const imgFailed = Boolean(imgErrorMap[slideIdx]);

  return (
    <section ref={sectionRef} id="top" className="bg-surface-canvas border-b border-slate-200/90">
      {/* Full-Width Bookstore Promotional Banner Slider + 3D Floating Book Showcase */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsPaused(false);
          }}
          className="relative rounded-2xl overflow-hidden bg-ink-950 text-white border border-ink-900 min-h-[390px] sm:min-h-[440px] flex items-center card-3d-surface"
        >
          {/* Background Image + High-Contrast Black/Blue Scrim */}
          <AnimatePresence mode="wait">
            {!imgFailed && (
              <motion.img
                key={slide.image}
                src={slide.image}
                alt={slide.imageAlt}
                width={1200}
                height={670}
                loading="eager"
                decoding="async"
                fetchPriority={slideIdx === 0 ? 'high' : 'low'}
                referrerPolicy="no-referrer"
                onError={() => setImgErrorMap((prev) => ({ ...prev, [slideIdx]: true }))}
                initial={prefersReducedMotion ? false : { opacity: 0.25, scale: 1.02 }}
                animate={{ opacity: 0.48, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </AnimatePresence>
          <div
            className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/90 to-navy-900/60"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-6 sm:px-12 lg:px-14 py-12">
            {/* Slide Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.title}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 max-w-2xl"
              >
                <p className="text-xs sm:text-sm font-bold text-gold-400 mb-3">
                  {slide.kicker}
                </p>

                <h1
                  className="font-display font-bold text-white leading-[1.12] tracking-tight"
                  style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
                >
                  {slide.title}
                </h1>

                <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                  {slide.subtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <a
                    href={slide.primaryHref}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                  >
                    <span>{slide.primaryLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={onOpenBulkQuote}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-royal-700 hover:bg-royal-600 rounded-lg transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Request Bulk Quotation</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Right Column: Subtle 3D Floating Book Editions */}
            <div className="hidden lg:flex lg:col-span-5 items-center justify-center perspective-3d h-[280px]">
              <div className="relative w-full max-w-[360px] h-full flex items-center justify-center">
                {hero3DBooks.map((book, idx) => {
                  const x = idx === 0 ? -78 : idx === 2 ? 78 : 0;
                  const y = idx === 1 ? -10 : 12;
                  const rot = idx === 0 ? -11 : idx === 2 ? 11 : 0;
                  const z = idx === 1 ? 30 : 20;
                  const scale = idx === 1 ? 1.05 : 0.88;

                  return (
                    <motion.button
                      key={book.id}
                      type="button"
                      onClick={() => onInspectBook(book)}
                      aria-label={`Inspect ${book.title}`}
                      animate={
                        prefersReducedMotion
                          ? { x, y, rotate: rot, scale }
                          : {
                              x,
                              y: [y, y - 9, y],
                              rotate: rot,
                              scale,
                            }
                      }
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { scale: scale + 0.08, y: y - 12, zIndex: 40 }
                      }
                      transition={{
                        y: { duration: 3.2 + idx * 0.5, repeat: Infinity, ease: 'easeInOut' },
                        default: { type: 'spring', stiffness: 220, damping: 20 },
                      }}
                      style={{ zIndex: z }}
                      className="absolute w-36 cursor-pointer"
                    >
                      <BookCover book={book} active3D={idx === 1} eager />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Left / Right Slider Arrows */}
          <button
            type="button"
            onClick={() =>
              setSlideIdx((prev) => (prev === 0 ? PROMO_SLIDES.length - 1 : prev - 1))
            }
            aria-label="Previous promotional banner"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-lg bg-ink-950/75 hover:bg-gold-400 hover:text-ink-950 text-white border border-white/20 absolute right-16 bottom-6 z-20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIdx((prev) => (prev + 1) % PROMO_SLIDES.length)}
            aria-label="Next promotional banner"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-lg bg-ink-950/75 hover:bg-gold-400 hover:text-ink-950 text-white border border-white/20 absolute right-4 bottom-6 z-20 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Slide Dots */}
          <div className="absolute left-6 sm:left-14 bottom-5 z-20 flex items-center gap-2">
            {PROMO_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to banner ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  slideIdx === idx ? 'w-8 bg-gold-400' : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Dedicated Pages Quick Portal Cards */}
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsPortalPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsPortalPaused(false);
          }}
          className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 perspective-3d"
        >
          {DEPARTMENT_PORTALS.map((portal, idx) => {
            const isActive = idx === activePortalIdx;
            return (
              <motion.button
                key={portal.id}
                type="button"
                onClick={() => onNavigatePage(portal.id)}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: isActive ? -5 : 0, scale: isActive ? 1.02 : 1 }
                }
                whileHover={
                  prefersReducedMotion
                    ? undefined
                    : { y: -6, scale: 1.03, rotateX: 2, rotateY: -2 }
                }
                transition={{ type: 'spring', stiffness: 250, damping: 22, delay: idx * 0.04 }}
                className={`text-left rounded-xl px-5 py-4 border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-royal-700 text-white border-ink-950 card-3d-surface-active ring-2 ring-gold-400'
                    : 'bg-surface-elevated text-ink-950 border-slate-200/90 card-3d-surface hover:border-royal-700'
                }`}
              >
                <div>
                  <p
                    className={`font-mono text-[11px] font-bold ${
                      isActive ? 'text-gold-400' : 'text-royal-700'
                    }`}
                  >
                    {portal.count}
                  </p>
                  <p className="font-display text-lg font-bold leading-snug mt-0.5">
                    {portal.title}
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      isActive ? 'text-blue-100' : 'text-slate-600'
                    }`}
                  >
                    {portal.subtitle}
                  </p>
                </div>
                <ArrowRight
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-gold-400' : 'text-royal-700'
                  }`}
                  aria-hidden="true"
                />
              </motion.button>
            );
          })}
        </div>

        {/* 4-Column Bookstore Trust Strip — Automatic Sequential Card Spotlight */}
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsTrustPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsTrustPaused(false);
          }}
          className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-3d"
        >
          {TRUST_STRIP.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeTrustIdx;
            return (
              <motion.div
                key={item.title}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        y: isActive ? -4 : 0,
                        scale: isActive ? 1.02 : 1,
                      }
                }
                whileHover={prefersReducedMotion ? undefined : { y: -5, scale: 1.02 }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 22,
                  delay: idx * 0.05,
                }}
                className={`bg-surface-card rounded-xl px-5 py-4 flex items-center gap-3.5 border transition-shadow ${
                  isActive
                    ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/60'
                    : 'border-slate-200/90 card-3d-surface'
                }`}
              >
                <motion.div
                  animate={
                    prefersReducedMotion || !isActive
                      ? { rotate: 0, scale: 1 }
                      : { rotate: [0, -6, 6, 0], scale: 1.06 }
                  }
                  transition={{ duration: 0.6 }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isActive ? 'bg-royal-700 text-gold-400' : 'bg-ink-950 text-gold-400'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </motion.div>
                <div>
                  <p className="text-sm font-bold text-ink-950">{item.title}</p>
                  <p className="text-xs text-slate-600">{item.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
