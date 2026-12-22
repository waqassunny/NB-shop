import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { STATIONERY_GROUPS } from '../data/stationery';
import type { BookItem, StationeryGroup, StorePage } from '../types/books';
import { StationeryVisual } from './StationeryVisual';

interface OfficeStationerySectionProps {
  onNavigatePage: (page: StorePage) => void;
  onAddToCart: (item: BookItem) => void;
  onInspectBook: (item: BookItem) => void;
  onOpenBulkQuote: () => void;
}

export function OfficeStationerySection({
  onNavigatePage,
  onAddToCart,
  onInspectBook,
  onOpenBulkQuote,
}: OfficeStationerySectionProps) {
  const { stationery } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const [selectedGroup, setSelectedGroup] = useState<StationeryGroup | 'All'>('All');

  const visibleItems = useMemo(() => {
    const filtered =
      selectedGroup === 'All'
        ? stationery
        : stationery.filter((item) => item.stationeryGroup === selectedGroup);
    return filtered.slice(0, 4);
  }, [stationery, selectedGroup]);

  return (
    <section
      id="office-stationery"
      aria-label="Corporate & Office Stationery Section"
      className="cv-auto bg-gradient-to-b from-amber-50/90 via-[#FFFDF7] to-amber-50/65 border-b border-amber-200/90 py-14"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Golden Light Corporate Division Header Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-amber-50 to-yellow-100/95 text-ink-950 p-6 sm:p-8 lg:p-10 mb-8 shadow-md border-2 border-amber-300/80">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/35 border border-amber-400/70 text-amber-950 text-xs font-bold mb-3">
                <Briefcase className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
                <span>Dedicated Division · Offices &amp; Corporate Companies</span>
              </div>

              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-ink-950">
                Corporate &amp; Office Stationery Supply
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-amber-950/80 leading-relaxed">
                Complete monthly office stationery procurement for corporate offices, banks, law
                firms, clinics, and companies — A4 paper cartons, lever arch box files, executive
                gift sets, whiteboards, toners, and GST/NTN commercial billing.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-amber-900">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  GST / Corporate Tax Invoices
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  Monthly Office Contracts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  Same-Day Karachi Dispatch
                </span>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigatePage('stationery')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-ink-950 hover:bg-amber-900 text-gold-400 text-sm font-extrabold shadow-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Open Full Stationery Page</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenBulkQuote}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-white/90 hover:bg-white text-amber-950 border border-amber-400 text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-amber-700" aria-hidden="true" />
                <span>Company Bulk Quote</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedGroup('All')}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedGroup === 'All'
                  ? 'bg-gold-400 text-ink-950 shadow-sm border border-amber-500/60'
                  : 'bg-white text-amber-950 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              All Office Supplies ({stationery.length})
            </button>
            {STATIONERY_GROUPS.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setSelectedGroup(group)}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedGroup === group
                    ? 'bg-gold-400 text-ink-950 shadow-sm border border-amber-500/60'
                    : 'bg-white text-amber-950 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                {group}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigatePage('stationery')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-800 hover:text-ink-950 cursor-pointer"
          >
            <span>View All {stationery.length} Stationery Items</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 4-Card Office & Company Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleItems.map((item, idx) => {
            const discountPct =
              item.originalPricePkr && item.originalPricePkr > item.pricePkr
                ? Math.round(
                    ((item.originalPricePkr - item.pricePkr) / item.originalPricePkr) * 100
                  )
                : 0;

            return (
              <motion.article
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="group bg-white rounded-2xl border border-amber-200/95 hover:border-amber-500 p-4 flex flex-col justify-between shadow-sm hover:shadow-lg transition-all"
              >
                <div>
                  <div className="relative mb-3.5">
                    {discountPct > 0 && (
                      <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-full bg-gold-400 text-ink-950 text-[10px] font-extrabold font-mono shadow-xs">
                        Save {discountPct}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectBook(item)}
                      className="w-full text-left cursor-pointer"
                      aria-label={`View specifications for ${item.title}`}
                    >
                      <StationeryVisual item={item} />
                    </button>
                  </div>

                  <p className="text-[11px] font-bold text-amber-800 truncate">
                    {item.stationeryGroup} · {item.availability}
                  </p>
                  <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-ink-950 leading-snug line-clamp-2 min-h-[2.6rem]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 truncate">{item.author}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-amber-100 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono tabular-nums text-base font-extrabold text-amber-900">
                      Rs. {item.pricePkr.toLocaleString()}
                    </span>
                    {item.originalPricePkr && (
                      <span className="font-mono tabular-nums text-xs text-slate-400 line-through">
                        Rs. {item.originalPricePkr.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAddToCart(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-extrabold rounded-lg bg-gold-400 hover:bg-amber-500 text-ink-950 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add to Order</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectBook(item)}
                      aria-label={`Inspect ${item.title}`}
                      className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-amber-200 bg-amber-50 hover:bg-ink-950 hover:text-gold-400 text-amber-900 transition-colors cursor-pointer shrink-0"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Bottom Corporate Contract Strip */}
        <div className="mt-8 rounded-xl bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 border border-amber-300 text-ink-950 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-400/50 border border-amber-400/70 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-amber-900" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink-950">
                Need a Monthly Office Stationery Rate List for Your Company?
              </p>
              <p className="text-xs text-amber-900/80">
                Corporate PO billing, custom leather diaries, A4 ream pallets &amp; doorstep
                office delivery across Karachi &amp; Pakistan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigatePage('stationery')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-ink-950 hover:bg-amber-900 text-gold-400 text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            <span>Explore Stationery Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
