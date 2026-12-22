import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BULK_IMAGE,
  INSTITUTIONAL_TESTIMONIALS,
  OUR_SERVICES,
  WHY_CHOOSE_US,
} from '../data/catalog';
import { useInViewport } from '../hooks/useInViewport';

interface ServicesAndBulkSectionProps {
  onOpenBulkQuote: () => void;
}

export function ServicesAndBulkSection({
  onOpenBulkQuote,
}: ServicesAndBulkSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { ref: sectionRef, inView } = useInViewport<HTMLDivElement>('300px');
  const [bulkImgFailed, setBulkImgFailed] = useState(false);

  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [activeBulkCardIdx, setActiveBulkCardIdx] = useState(0);
  const [activeWhyIdx, setActiveWhyIdx] = useState(0);
  const [activeProofIdx, setActiveProofIdx] = useState(0);

  const [isServicesPaused, setIsServicesPaused] = useState(false);
  const [isBulkPaused, setIsBulkPaused] = useState(false);
  const [isWhyPaused, setIsWhyPaused] = useState(false);
  const [isProofPaused, setIsProofPaused] = useState(false);

  useEffect(() => {
    if (!inView || isServicesPaused) return;
    const timer = window.setInterval(() => {
      setActiveServiceIdx((prev) => (prev + 1) % OUR_SERVICES.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, isServicesPaused]);

  useEffect(() => {
    if (!inView || isBulkPaused) return;
    const timer = window.setInterval(() => {
      setActiveBulkCardIdx((prev) => (prev + 1) % 2);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [inView, isBulkPaused]);

  useEffect(() => {
    if (!inView || isWhyPaused) return;
    const timer = window.setInterval(() => {
      setActiveWhyIdx((prev) => (prev + 1) % WHY_CHOOSE_US.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [inView, isWhyPaused]);

  useEffect(() => {
    if (!inView || isProofPaused) return;
    const timer = window.setInterval(() => {
      setActiveProofIdx((prev) => (prev + 1) % INSTITUTIONAL_TESTIMONIALS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [inView, isProofPaused]);

  return (
    <div ref={sectionRef}>
      {/* Our Services */}
      <section id="services" className="cv-auto bg-surface-soft border-b border-blue-200/80 py-14 lg:py-18">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold text-royal-700 mb-2">
                Dedicated Procurement Solutions
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-ink-950 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Our Services
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-600 max-w-md">
              Tailored supply chains for academic campuses, public and research libraries, legal
              chambers, and corporate learning teams.
            </p>
          </div>

          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsServicesPaused(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsServicesPaused(false);
            }}
            className="perspective-3d grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {OUR_SERVICES.map((service, idx) => {
              const isActive = idx === activeServiceIdx;
              return (
                <motion.div
                  key={service.title}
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
                    delay: idx * 0.04,
                  }}
                  className={`bg-surface-elevated rounded-xl p-6 flex flex-col justify-between border transition-shadow ${
                    isActive
                      ? 'border-royal-700 card-3d-surface-active ring-2 ring-gold-400/75'
                      : 'border-blue-200/80 card-3d-surface hover:border-ink-950'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`font-mono text-sm font-bold px-2 py-0.5 rounded-md transition-colors ${
                          isActive
                            ? 'bg-gold-400 text-ink-950'
                            : 'text-royal-700'
                        }`}
                      >
                        {service.number}
                      </span>
                      <span className="text-xs text-slate-500">{service.audience}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-ink-950">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={onOpenBulkQuote}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isActive ? 'text-royal-700' : 'text-ink-950 hover:text-royal-700'
                      }`}
                    >
                      <span>Request Service Quotation</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bulk Order Section (Bold Black + Blue + Yellow + White) */}
      <section id="bulk-orders" className="cv-auto bg-ink-950 text-white py-16 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-gold-400 tracking-wide mb-3">
                Institutional &amp; Corporate Supply
              </p>

              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight tracking-wide"
                style={{ textWrap: 'balance' }}
              >
                Need Books in Bulk?
              </h2>

              <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed tracking-wide">
                We Supply Schools, Colleges, Universities, Libraries and Corporate Organizations.
                Contact Us for Special Institutional Pricing.
              </p>

              <div
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setIsBulkPaused(true);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setIsBulkPaused(false);
                }}
                className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-200"
              >
                {[
                  {
                    title: 'Tiered Volume Discounts',
                    desc: 'Preferential pricing slabs for 25+, 250+, and 1,000+ copy institutional orders.',
                  },
                  {
                    title: 'Formal PO & Tax Invoicing',
                    desc: 'Proforma quotations within 24 hours with ISBN verification and campus delivery.',
                  },
                ].map((card, idx) => {
                  const isActive = idx === activeBulkCardIdx;
                  return (
                    <motion.div
                      key={card.title}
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
                      whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.02 }}
                      transition={{ type: 'spring', stiffness: 250, damping: 22 }}
                      className={`bg-ink-900 rounded-lg p-4 border transition-colors ${
                        isActive
                          ? 'border-gold-400 shadow-lg ring-1 ring-gold-400/60'
                          : 'border-white/10'
                      }`}
                    >
                      <p className="font-semibold text-gold-400">{card.title}</p>
                      <p className="mt-1 text-xs text-slate-300">{card.desc}</p>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenBulkQuote}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Request Bulk Quotation</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#contact"
                  className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-royal-700 hover:bg-royal-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Speak with Procurement Desk
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.015 }}
                transition={{ duration: 0.45 }}
                className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden bg-ink-900 border border-white/15"
              >
                {!bulkImgFailed ? (
                  <img
                    src={BULK_IMAGE}
                    alt="Naimal Book Shop bulk textbook fulfillment and distribution warehouse"
                    width={1200}
                    height={670}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setBulkImgFailed(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center">
                    <Building2 className="w-12 h-12 text-gold-400 mb-3" />
                    <p className="font-display text-xl font-semibold">
                      Institutional Fulfillment Center
                    </p>
                    <p className="text-sm text-slate-300 mt-1">
                      Palletized campus &amp; library shipments across all regions.
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us? & Adjacent Institutional Proof */}
      <section id="why-choose-us" className="cv-auto bg-surface-card border-b border-blue-200/80 py-14 lg:py-18">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-royal-700 mb-2">
              The Naimal Book Shop Standard
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold text-ink-950 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Why Choose Us?
            </h2>
          </div>

          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsWhyPaused(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsWhyPaused(false);
            }}
            className="perspective-3d grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5"
          >
            {WHY_CHOOSE_US.map((item, idx) => {
              const isActive = idx === activeWhyIdx;
              return (
                <motion.div
                  key={item.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          y: isActive ? -6 : 0,
                          scale: isActive ? 1.025 : 1,
                        }
                  }
                  whileHover={prefersReducedMotion ? undefined : { y: -7, scale: 1.03, rotateX: 2, rotateY: -2 }}
                  transition={{
                    type: 'spring',
                    stiffness: 250,
                    damping: 22,
                    delay: idx * 0.04,
                  }}
                  className={`rounded-xl p-5 flex flex-col justify-between border transition-shadow ${
                    isActive
                      ? 'bg-surface-elevated border-royal-700 card-3d-surface-active ring-2 ring-gold-400/75'
                      : 'bg-surface-soft border-blue-200/80 card-3d-surface'
                  }`}
                >
                  <div>
                    <CheckCircle2
                      className={`w-5 h-5 mb-3 transition-transform ${
                        isActive ? 'text-royal-700 scale-110' : 'text-royal-700'
                      }`}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg font-semibold text-ink-950">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <p className="mt-4 pt-3 border-t border-slate-200 font-mono text-xs font-bold text-ink-950">
                    {item.metric}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Attributable Institutional Proof */}
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsProofPaused(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsProofPaused(false);
            }}
            className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {INSTITUTIONAL_TESTIMONIALS.map((t, idx) => {
              const isActive = idx === activeProofIdx;
              return (
                <motion.blockquote
                  key={t.name}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          y: isActive ? -4 : 0,
                          scale: isActive ? 1.015 : 1,
                        }
                  }
                  whileHover={prefersReducedMotion ? undefined : { y: -5, scale: 1.02, rotateX: 1.5 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                  className={`rounded-xl p-6 sm:p-7 flex flex-col justify-between border transition-shadow ${
                    isActive
                      ? 'bg-surface-elevated border-royal-700 card-3d-surface-active ring-2 ring-gold-400/70'
                      : 'bg-surface-soft border-blue-200/80 card-3d-surface'
                  }`}
                >
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    “{t.quote}”
                  </p>
                  <footer className="mt-5 pt-4 border-t border-slate-200">
                    <p className="text-sm font-semibold text-ink-950">{t.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.role} · {t.organization}
                    </p>
                  </footer>
                </motion.blockquote>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
