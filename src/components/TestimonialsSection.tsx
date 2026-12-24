import React from 'react';
import { BadgeCheck, Quote, Star } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';

export function TestimonialsSection() {
  const { testimonials } = useCatalog();

  if (!testimonials.enabled || testimonials.items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="cv-auto bg-surface-canvas border-b border-blue-200/80 py-14 lg:py-18"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-royal-700 mb-2">
              Customer Reviews &amp; Verified Orders
            </p>
            <h2
              id="testimonials-heading"
              className="font-display text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight"
            >
              {testimonials.headline}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              {testimonials.subtitle}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-blue-200/80 shadow-xs shrink-0 self-start md:self-auto">
            <div className="flex items-center gap-0.5 text-amber-500">
              {[0, 1, 2, 3, 4].map((idx) => (
                <Star key={idx} className="w-4 h-4 fill-current" aria-hidden="true" />
              ))}
            </div>
            <span className="text-xs font-bold text-ink-950">5.0 Rated Bookshop</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {testimonials.items.map((review) => (
            <article
              key={review.id}
              className="bg-surface-elevated border border-blue-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4 card-3d-surface"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote className="w-4 h-4 text-royal-600/40 shrink-0" aria-hidden="true" />
                </div>

                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy-900 truncate">{review.name}</p>
                  {review.verifiedTag && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-100 text-amber-900 text-[10px] font-bold shrink-0">
                      <BadgeCheck className="w-3 h-3 text-royal-700" aria-hidden="true" />
                      <span>{review.verifiedTag}</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {review.role} · {review.location}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
