import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { useInViewport } from '../hooks/useInViewport';
import { BookCategory, BookItem } from '../types/books';

interface BookReelSlide {
  id: string;
  headline: string;
  subline: string;
  category: BookCategory;
  imagePath?: string;
  themeBg: string;
  featuredBookId: string;
}

const REEL_SLIDES: BookReelSlide[] = [
  {
    id: 'reel-law',
    headline: 'Statutes & Global Law Editions',
    subline: 'Constitutional, Commercial & Bar Exam Compendiums',
    category: 'Law Books',
    imagePath: '/assets/images/cat_law_business_1796980365315.webp',
    themeBg: 'linear-gradient(160deg, #09090B 0%, #1D4ED8 100%)',
    featuredBookId: 'bk-law-constitutional',
  },
  {
    id: 'reel-cs',
    headline: 'Tech & Computer Science',
    subline: 'Algorithms, AI Systems & Cambridge O/A Level',
    category: 'Computer Science and IT Books',
    imagePath: '/assets/images/cat_cs_cambridge_1796980363363.webp',
    themeBg: 'linear-gradient(160deg, #1D4ED8 0%, #09090B 100%)',
    featuredBookId: 'bk-cs-algorithms',
  },
  {
    id: 'reel-mindset',
    headline: 'Books That Build Your Mindset',
    subline: 'Strategic Leadership, Academic Excellence & Growth',
    category: 'Business and Management Books',
    imagePath: '/assets/images/hero_library_books_1796980363343.webp',
    themeBg: 'linear-gradient(160deg, #0B1F44 0%, #1D4ED8 55%, #09090B 100%)',
    featuredBookId: 'bk-biz-strategy',
  },
  {
    id: 'reel-campus',
    headline: 'Medical, Nursing & University',
    subline: 'MBBS Clinical Manuals, BSN Nursing & University Textbooks',
    category: 'Medical & Nursing Books',
    imagePath: '/assets/images/cat_university_school_1796980363193.webp',
    themeBg: 'linear-gradient(160deg, #09090B 0%, #0F766E 100%)',
    featuredBookId: 'bk-med-gray-anatomy',
  },
  {
    id: 'reel-fiction',
    headline: 'Bestselling Novels & Classics',
    subline: 'Khaled Hosseini, Elif Shafak, Orwell & Collector Hardcovers',
    category: 'Novels & Literary Fiction',
    imagePath: '/assets/images/cat_fiction_reference_1796980364858.webp',
    themeBg: 'linear-gradient(160deg, #1E3A8A 0%, #09090B 100%)',
    featuredBookId: 'bk-novel-kite',
  },
];

interface BookReelsSliderProps {
  onSelectCategory: (cat: BookCategory) => void;
  onInspectBook: (book: BookItem) => void;
}

export function BookReelsSlider({
  onSelectCategory,
  onInspectBook,
}: BookReelsSliderProps) {
  const { books: catalogBooks } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('300px');
  const [activeIdx, setActiveIdx] = useState(2);
  const [isPaused, setIsPaused] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const total = REEL_SLIDES.length;

  useEffect(() => {
    if (!inView || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, isPaused, total]);

  const getRelativeOffset = (index: number) => {
    let diff = index - activeIdx;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const handlePrev = () => setActiveIdx((prev) => (prev - 1 + total) % total);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % total);

  const handleSlideActivate = (slide: BookReelSlide, offset: number, idx: number) => {
    if (offset !== 0) {
      setActiveIdx(idx);
      return;
    }
    const book = catalogBooks.find((b) => b.id === slide.featuredBookId);
    if (book) {
      onInspectBook(book);
    } else {
      onSelectCategory(slide.category);
      document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Curated Book Reels Coverflow Slider"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsPaused(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsPaused(false);
      }}
      className="bg-surface-soft border-b border-slate-200/90 py-14 overflow-hidden"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold text-royal-700 mb-1">Curated Spotlight Reels</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
              Explore Collections &amp; Signature Editions
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume automatic slider' : 'Pause automatic slider'}
              className="w-10 h-10 rounded-full border border-slate-300 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isPaused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous spotlight slide"
              className="w-10 h-10 rounded-full border border-slate-300 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next spotlight slide"
              className="w-10 h-10 rounded-full border border-slate-300 bg-surface-elevated hover:bg-ink-950 hover:text-gold-400 text-ink-950 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5-Card 3D Coverflow Stage (Auto-Rotating Spring Motion) */}
        <div className="relative h-[430px] sm:h-[470px] flex items-center justify-center perspective-3d">
          {REEL_SLIDES.map((slide, idx) => {
            const offset = getRelativeOffset(idx);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;

            const translateX = offset * 230;
            const rotateY = offset * -16;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.85 : 0.72;
            const zIndex = 30 - absOffset * 10;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.88 : 0.55;
            const hasImageError = imgErrors[slide.id];

            return (
              <motion.div
                key={slide.id}
                animate={{
                  x: translateX,
                  rotateY,
                  scale,
                  opacity,
                }}
                whileHover={
                  prefersReducedMotion
                    ? undefined
                    : { scale: isCenter ? 1.02 : scale + 0.03, rotateY: 0 }
                }
                transition={{
                  type: 'spring',
                  stiffness: 230,
                  damping: 26,
                }}
                style={{ zIndex, transformStyle: 'preserve-3d' }}
                className="absolute w-[245px] sm:w-[272px] h-[400px] sm:h-[440px]"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSlideActivate(slide, offset, idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSlideActivate(slide, offset, idx);
                    }
                  }}
                  aria-label={`${slide.headline} — ${isCenter ? 'Inspect featured book' : 'Focus slide'}`}
                  style={{ background: slide.themeBg }}
                  className={`relative w-full h-full rounded-2xl overflow-hidden text-white cursor-pointer flex flex-col justify-between border-2 transition-shadow ${
                    isCenter
                      ? 'border-gold-400 shadow-2xl'
                      : 'border-white/20 shadow-lg'
                  }`}
                >
                  {slide.imagePath && !hasImageError && (
                    <img
                      src={slide.imagePath}
                      alt={slide.headline}
                      loading="lazy"
                      decoding="async"
                      width={272}
                      height={440}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [slide.id]: true }))
                      }
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                        isCenter ? 'opacity-45' : 'opacity-60'
                      }`}
                    />
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-royal-700/35"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 pt-5 px-5 text-center">
                    <p className="font-display text-sm font-bold tracking-wide text-gold-400">
                      NAIMAL
                    </p>
                    <p className="text-[10px] tracking-[0.2em] text-white/85 uppercase">
                      BOOK SHOP
                    </p>
                  </div>

                  <div className="relative z-10 px-6 text-center my-auto flex flex-col items-center">
                    <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight text-white">
                      {slide.headline}
                    </h3>
                    <p className="mt-2.5 text-xs text-slate-200 leading-relaxed line-clamp-2">
                      {slide.subline}
                    </p>

                    <motion.span
                      animate={
                        prefersReducedMotion || !isCenter
                          ? { y: 0, scale: 1 }
                          : { y: [0, -5, 0], scale: [1.02, 1.1, 1.02] }
                      }
                      transition={
                        isCenter && !prefersReducedMotion
                          ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                          : { duration: 0.3 }
                      }
                      className={`mt-5 w-12 h-12 rounded-full inline-flex items-center justify-center ${
                        isCenter
                          ? 'bg-gold-400 text-ink-950 shadow-lg'
                          : 'bg-white/20 text-white backdrop-blur-xs'
                      }`}
                    >
                      {isCenter ? (
                        <Sparkles className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      )}
                    </motion.span>
                  </div>

                  <div className="relative z-10 px-3 pb-3">
                    <div className="bg-white text-ink-950 rounded-full px-3 py-1.5 flex items-center justify-between gap-2 text-[10px] font-bold shadow-sm">
                      <span className="px-2 py-0.5 rounded-full bg-gold-400 text-ink-950 shrink-0">
                        {isCenter ? 'View Book' : 'Preview'}
                      </span>
                      <span className="truncate text-ink-950">naimalbookshop.com</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Coverflow Dots */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {REEL_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Select ${slide.headline}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                activeIdx === idx ? 'w-7 bg-royal-700' : 'w-2 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
