import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { useInViewport } from '../hooks/useInViewport';
import type { ClientPartner } from '../types/books';

export function PartnerLogoEmblem({ client }: { client: ClientPartner }) {
  const { bg, ring, accent, text } = client.palette;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [client.logoImage]);

  if (client.logoImage && !imgFailed) {
    return (
      <div
        className="relative w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-md border-2 overflow-hidden bg-white p-1"
        style={{ borderColor: ring }}
      >
        <img
          src={client.logoImage}
          alt={client.name}
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain rounded-xl"
        />
      </div>
    );
  }

  return (
    <div
      className="relative w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-md border-2 overflow-hidden"
      style={{
        backgroundColor: bg,
        borderColor: ring,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {client.crestStyle === 'shield' && (
          <>
            <path
              d="M32 7L51 14V31C51 43 42.5 52 32 56.5C21.5 52 13 43 13 31V14L32 7Z"
              stroke={ring}
              strokeWidth="2.5"
              fill={accent}
              fillOpacity="0.32"
            />
            <path d="M21 22H43" stroke={ring} strokeWidth="1.5" strokeOpacity="0.65" />
          </>
        )}

        {client.crestStyle === 'starbook' && (
          <>
            <circle cx="32" cy="32" r="24" stroke={ring} strokeWidth="2" strokeDasharray="3 3" />
            <path
              d="M17 44C21 41 26 41 32 44C38 41 43 41 47 44V21C43 18.5 38 18.5 32 21.5C26 18.5 21 18.5 17 21V44Z"
              fill={accent}
              fillOpacity="0.45"
              stroke={ring}
              strokeWidth="1.8"
            />
          </>
        )}

        {client.crestStyle === 'dome' && (
          <>
            <circle cx="32" cy="32" r="23" stroke={ring} strokeWidth="2" />
            <path
              d="M18 46H46M21 46V30C21 23 26 17 32 15C38 17 43 23 43 30V46"
              stroke={ring}
              strokeWidth="1.8"
              fill={accent}
              fillOpacity="0.35"
            />
          </>
        )}

        {client.crestStyle === 'laurel' && (
          <>
            <circle cx="32" cy="32" r="23" stroke={ring} strokeWidth="2" />
            <path
              d="M18 44C13 36 14 23 22 17M46 44C51 36 50 23 42 17"
              stroke={ring}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <polygon points="32,12 34.5,17.5 40.5,18 36,22 37.5,28 32,25 26.5,28 28,22 23.5,18 29.5,17.5" fill={ring} />
          </>
        )}

        {client.crestStyle === 'crown' && (
          <>
            <rect
              x="10"
              y="10"
              width="44"
              height="44"
              rx="10"
              stroke={ring}
              strokeWidth="2"
              fill={accent}
              fillOpacity="0.18"
            />
            <path
              d="M18 23L24 14L32 21L40 14L46 23H18Z"
              fill={ring}
              fillOpacity="0.88"
            />
          </>
        )}

        {client.crestStyle === 'pillars' && (
          <>
            <rect x="11" y="11" width="42" height="42" rx="21" stroke={ring} strokeWidth="2" />
            <path
              d="M20 46H44M22 22H42M24 22V46M32 22V46M40 22V46"
              stroke={accent}
              strokeWidth="2"
              strokeOpacity="0.7"
            />
          </>
        )}

        {client.crestStyle === 'diamond' && (
          <>
            <polygon
              points="32,8 56,32 32,56 8,32"
              stroke={ring}
              strokeWidth="2.2"
              fill={accent}
              fillOpacity="0.18"
            />
            <polygon points="32,14 50,32 32,50 14,32" stroke={accent} strokeWidth="1.2" strokeOpacity="0.7" />
          </>
        )}

        {client.crestStyle === 'compass' && (
          <>
            <circle cx="32" cy="32" r="23" stroke={ring} strokeWidth="2.2" strokeDasharray="4 2" />
            <circle cx="32" cy="32" r="16" stroke={accent} strokeWidth="1.5" />
          </>
        )}
      </svg>

      <span
        className="absolute inset-0 flex items-center justify-center font-display text-xs sm:text-sm font-extrabold tracking-wider drop-shadow-xs"
        style={{
          color: text,
          paddingTop: client.crestStyle === 'crown' ? '12px' : '0px',
        }}
      >
        {client.shortCode}
      </span>
    </div>
  );
}

interface InstitutionalClientsSectionProps {
  onOpenBulkQuote: () => void;
}

export function InstitutionalClientsSection({
  onOpenBulkQuote,
}: InstitutionalClientsSectionProps) {
  const { partners } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('300px');
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!inView || isPaused || partners.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % partners.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [inView, isPaused, partners.length]);

  if (partners.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      id="our-clients"
      aria-labelledby="clients-heading"
      className="cv-auto bg-surface-soft border-b border-blue-200/80 py-12 lg:py-16"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-royal-700 mb-1.5">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Trusted Institutional &amp; Academic Partners</span>
            </p>
            <h2
              id="clients-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-ink-950 tracking-tight"
            >
              Our Valued Clients &amp; Partner Schools
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenBulkQuote}
            className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2.5 text-xs font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg border border-ink-950/15 transition-colors cursor-pointer shrink-0"
          >
            <span>Become a Partner Institution</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Floating & Gently Hanging Animated Logo Cards Grid */}
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setIsPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsPaused(false);
          }}
          className="perspective-3d grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 py-2"
        >
          {partners.map((client, idx) => {
            const isHighlighted = idx === activeIdx % partners.length;
            const isCtaTile = Boolean(client.isBulkCta || client.id === 'and-more');
            const floatVariant = idx % 2 === 0 ? 'partner-float-a' : 'partner-float-b';
            const floatDelay = `${-((idx * 0.85) % 5.4).toFixed(2)}s`;
            const floatDuration = `${(5.2 + (idx % 4) * 0.45).toFixed(2)}s`;

            return (
              <div
                key={client.id}
                className={`partner-float-card ${floatVariant} relative`}
                style={{
                  animationDelay: floatDelay,
                  animationDuration: floatDuration,
                }}
              >
                {/* Subtle hanging pin dot at top center */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 w-3 h-3 rounded-full border-2 border-white shadow-xs transition-colors ${
                    isHighlighted ? 'bg-gold-400' : 'bg-royal-600/85'
                  }`}
                />

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          y: isHighlighted ? -4 : 0,
                          scale: isHighlighted ? 1.02 : 1,
                        }
                  }
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : { y: -8, scale: 1.03, rotateX: 2, rotateY: -2 }
                  }
                  transition={{
                    type: 'spring',
                    stiffness: 250,
                    damping: 22,
                    delay: Math.min(idx * 0.04, 0.2),
                  }}
                  onClick={isCtaTile ? onOpenBulkQuote : undefined}
                  className={`group rounded-2xl p-4 sm:p-5 border flex items-center gap-4 transition-shadow h-full ${
                    isCtaTile ? 'cursor-pointer' : ''
                  } ${
                    isHighlighted
                      ? 'bg-surface-elevated border-royal-700 card-3d-surface-active ring-2 ring-gold-400/80'
                      : 'bg-surface-card border-blue-200/80 card-3d-surface hover:border-ink-950'
                  }`}
                >
                  <PartnerLogoEmblem client={client} />

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm sm:text-base font-bold text-ink-950 leading-snug group-hover:text-royal-700 transition-colors">
                      {client.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-semibold text-royal-700 truncate">
                      {client.location}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 truncate">
                      {client.scope}
                    </p>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
