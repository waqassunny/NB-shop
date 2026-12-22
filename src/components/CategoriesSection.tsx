import React, { useEffect, useState } from 'react';
import { ArrowUpRight, BookMarked } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ALL_CATEGORIES, CATEGORY_HIGHLIGHTS } from '../data/catalog';
import { useInViewport } from '../hooks/useInViewport';
import { BookCategory } from '../types/books';

interface CategoriesSectionProps {
  selectedCategory: BookCategory | 'All';
  onSelectCategory: (category: BookCategory | 'All') => void;
}

export function CategoriesSection({
  selectedCategory,
  onSelectCategory,
}: CategoriesSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('300px');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeHighlightIdx, setActiveHighlightIdx] = useState(0);
  const [activeDivisionIdx, setActiveDivisionIdx] = useState(0);
  const [isHighlightsPaused, setIsHighlightsPaused] = useState(false);
  const [isDivisionsPaused, setIsDivisionsPaused] = useState(false);

  useEffect(() => {
    if (!inView || isHighlightsPaused) return;
    const timer = window.setInterval(() => {
      setActiveHighlightIdx((prev) => (prev + 1) % CATEGORY_HIGHLIGHTS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, isHighlightsPaused]);

  useEffect(() => {
    if (!inView || isDivisionsPaused) return;
    const timer = window.setInterval(() => {
      setActiveDivisionIdx((prev) => (prev + 1) % ALL_CATEGORIES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [inView, isDivisionsPaused]);

  const handleChooseCategory = (category: BookCategory) => {
    onSelectCategory(category);
    const booksEl = document.getElementById('books');
    if (booksEl) {
      booksEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="categories"
      className="cv-auto bg-surface-canvas border-b border-blue-200/80 py-14 lg:py-18"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-royal-700 mb-2">Shop by Category</p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold text-ink-950 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Book Categories Across Every Discipline
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 max-w-md">
            Select any subject division to browse verified textbooks, professional references,
            Cambridge resources, and general fiction.
          </p>
        </div>

        {/* 4 Visual Category Cards — Automatic Sequential Card Spotlight */}
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsHighlightsPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsHighlightsPaused(false);
          }}
          className="perspective-3d grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {CATEGORY_HIGHLIGHTS.map((highlight, idx) => {
            const primaryCategory = highlight.categories[0];
            const isFailed = failedImages[highlight.id];
            const isActive = idx === activeHighlightIdx;

            return (
              <motion.button
                key={highlight.id}
                type="button"
                onClick={() => handleChooseCategory(primaryCategory)}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        y: isActive ? -6 : 0,
                        scale: isActive ? 1.02 : 1,
                      }
                }
                whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.025, rotateX: 2, rotateY: -2 }}
                transition={{
                  type: 'spring',
                  stiffness: 250,
                  damping: 22,
                  delay: idx * 0.05,
                }}
                className={`group text-left bg-surface-elevated rounded-xl border overflow-hidden flex flex-col cursor-pointer transition-shadow ${
                  isActive
                    ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/75'
                    : 'border-blue-200/80 card-3d-surface hover:border-ink-950'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {!isFailed ? (
                    <img
                      src={highlight.imagePath}
                      alt={highlight.imageAlt}
                      width={720}
                      height={540}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [highlight.id]: true }))
                      }
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        isActive ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-ink-950 text-white text-center">
                      <BookMarked className="w-8 h-8 text-gold-400 mb-2" />
                      <span className="font-display text-sm font-semibold">{highlight.title}</span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`font-display text-lg font-semibold transition-colors ${
                          isActive ? 'text-royal-700' : 'text-ink-950 group-hover:text-royal-700'
                        }`}
                      >
                        {highlight.title}
                      </h3>
                      <ArrowUpRight
                        className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                          isActive
                            ? 'text-royal-700 translate-x-0.5 -translate-y-0.5'
                            : 'text-slate-400 group-hover:text-royal-700'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {highlight.subtitle}
                    </p>
                  </div>

                  <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    {highlight.categories.join(' · ')}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* All 12 Categories Quick Directory — Sequential Pulse */}
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsDivisionsPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsDivisionsPaused(false);
          }}
          className="mt-8 bg-surface-elevated border border-blue-200/80 rounded-xl p-5 sm:p-6 card-3d-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h3 className="text-sm font-semibold text-ink-950">
              All 12 Specialized Book Divisions
            </h3>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="text-xs font-semibold text-royal-700 hover:text-ink-950 underline-offset-4 hover:underline cursor-pointer"
            >
              Show All Categories
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ALL_CATEGORIES.map((category, idx) => {
              const active = selectedCategory === category;
              const isSpotlight = idx === activeDivisionIdx;
              return (
                <motion.button
                  key={category}
                  type="button"
                  onClick={() => handleChooseCategory(category)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          y: isSpotlight && !active ? -3 : 0,
                          scale: isSpotlight && !active ? 1.02 : 1,
                        }
                  }
                  whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.02 }}
                  transition={{
                    type: 'spring',
                    stiffness: 280,
                    damping: 22,
                    delay: idx * 0.025,
                  }}
                  className={`text-left px-3.5 py-2.5 min-h-[42px] rounded-lg text-xs font-semibold transition-colors duration-150 border cursor-pointer truncate ${
                    active
                      ? 'bg-ink-950 text-gold-400 border-ink-950'
                      : isSpotlight
                        ? 'bg-royal-700 text-white border-royal-700 shadow-sm'
                        : 'bg-surface-soft text-ink-950 border-blue-200 hover:border-royal-700 hover:text-royal-700'
                  }`}
                  title={category}
                >
                  {category}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
