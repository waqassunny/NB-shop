import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  Heart,
  PackageCheck,
  Plus,
  Receipt,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { STATIONERY_GROUPS } from '../data/stationery';
import type { AvailabilityStatus, BookItem, StationeryGroup, StorePage } from '../types/books';
import { StationeryVisual } from './StationeryVisual';

interface OfficeStationeryPageViewProps {
  searchQuery: string;
  wishlistIds: string[];
  onNavigatePage: (page: StorePage) => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (item: BookItem) => void;
  onInspectBook: (item: BookItem) => void;
  onOpenBulkQuote: () => void;
}

const CORPORATE_TIERS = [
  {
    icon: Receipt,
    title: 'GST / NTN Commercial Invoicing',
    desc: 'Formal company quotations, tax invoices, and approved purchase-order settlement for registered offices.',
  },
  {
    icon: PackageCheck,
    title: 'Monthly Replenishment Contracts',
    desc: 'Lock fixed quarterly rates on A4 copy paper cartons, lever arch box files, pens, and printer toners.',
  },
  {
    icon: Truck,
    title: 'Direct Office Desk Delivery',
    desc: 'Same-day courier across Karachi and tracked nationwide pallet dispatch for multi-branch enterprises.',
  },
];

export function OfficeStationeryPageView({
  searchQuery,
  wishlistIds,
  onNavigatePage,
  onToggleWishlist,
  onAddToCart,
  onInspectBook,
  onOpenBulkQuote,
}: OfficeStationeryPageViewProps) {
  const { stationery } = useCatalog();
  const prefersReducedMotion = useReducedMotion();
  const [selectedGroup, setSelectedGroup] = useState<StationeryGroup | 'All'>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityStatus>('All');
  const [localSearch, setLocalSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    return stationery.filter((item) => {
      if (selectedGroup !== 'All' && item.stationeryGroup !== selectedGroup) {
        return false;
      }
      if (availabilityFilter !== 'All' && item.availability !== availabilityFilter) {
        return false;
      }
      if (q) {
        const hit =
          item.title.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.publisher.toLowerCase().includes(q) ||
          item.isbn.toLowerCase().includes(q) ||
          (item.stationeryGroup ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [stationery, selectedGroup, availabilityFilter, localSearch, searchQuery]);

  return (
    <div className="bg-amber-50/45 min-h-[75vh]">
      {/* Golden Light Corporate Stationery Hero */}
      <section className="bg-gradient-to-br from-amber-100 via-amber-50 to-yellow-100 text-ink-950 border-b border-amber-300">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <button
              type="button"
              onClick={() => onNavigatePage('home')}
              className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home Storefront</span>
            </button>

            <span className="font-mono text-xs font-semibold text-amber-900">
              {filteredItems.length} Corporate Office Supplies Available
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/45 border border-amber-400 text-amber-950 text-xs font-bold mb-3">
                <Briefcase className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
                <span>Naimal B2B Division · Offices, Banks &amp; Companies</span>
              </div>

              <h1
                className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink-950"
                style={{ textWrap: 'balance' }}
              >
                Office &amp; Corporate Stationery
              </h1>

              <p className="mt-4 text-sm sm:text-base text-amber-950/80 leading-relaxed max-w-2xl">
                Reliable wholesale and monthly replenishment supply for offices, corporate firms,
                universities, and administrative departments — featuring 80gsm A4 paper cartons,
                lever arch box files, whiteboards, toners, executive gift boxes, and desk hardware.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-semibold text-amber-900">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Up to 25% Company Bulk Savings</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Custom Branded Executive Diaries</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Purchase Order &amp; COD Accepted</span>
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#stationery-catalog"
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-ink-950 hover:bg-amber-900 text-gold-400 text-sm font-extrabold transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Shop Office Supplies</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenBulkQuote}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-white hover:bg-amber-50 text-amber-950 border border-amber-400 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>Request Corporate Quotation</span>
                </button>
              </div>
            </motion.div>

            {/* Right B2B Value Cards */}
            <div className="lg:col-span-5 grid grid-cols-1 gap-3.5">
              {CORPORATE_TIERS.map((tier) => {
                const Icon = tier.icon;
                return (
                  <div
                    key={tier.title}
                    className="rounded-xl bg-white/85 backdrop-blur-xs border border-amber-300/80 p-4 flex items-start gap-3.5 shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-xl bg-gold-400 text-ink-950 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-ink-950">{tier.title}</h2>
                      <p className="mt-1 text-xs text-amber-950/75 leading-relaxed">{tier.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Stationery Catalog Grid */}
      <section id="stationery-catalog" className="py-12 lg:py-14">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Filter & Search Bar */}
          <div className="bg-white border border-amber-200/90 rounded-2xl p-4 sm:p-5 mb-8 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedGroup('All')}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedGroup === 'All'
                    ? 'bg-gold-400 text-ink-950 shadow-sm border border-amber-500/60'
                    : 'bg-amber-50 text-amber-950 hover:bg-amber-200/70'
                }`}
              >
                All Supplies ({stationery.length})
              </button>
              {STATIONERY_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedGroup === group
                      ? 'bg-gold-400 text-ink-950 shadow-sm border border-amber-500/60'
                      : 'bg-amber-50 text-amber-950 hover:bg-amber-200/70'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter paper, files, pens, toner..."
                aria-label="Filter office stationery items"
                className="min-h-[38px] px-3 py-1.5 text-xs bg-amber-50/70 border border-amber-200 rounded-lg text-ink-950 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />

              <select
                value={availabilityFilter}
                onChange={(e) =>
                  setAvailabilityFilter(e.target.value as 'All' | AvailabilityStatus)
                }
                aria-label="Filter stationery by stock status"
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-white border border-amber-200 rounded-lg text-ink-950"
              >
                <option value="All">All Stock</option>
                <option value="In Stock">In Stock</option>
                <option value="Bulk Available">Bulk Available</option>
              </select>

              {(selectedGroup !== 'All' || availabilityFilter !== 'All' || localSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroup('All');
                    setAvailabilityFilter('All');
                    setLocalSearch('');
                  }}
                  className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white border border-amber-200 rounded-2xl p-12 text-center shadow-sm">
              <h2 className="font-display text-2xl font-bold text-ink-950">
                No matching stationery supplies found
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Need a custom corporate SKU, branded diary, or specific printer toner? Contact our
                corporate desk directly on WhatsApp +92 341 2170973.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup('All');
                  setAvailabilityFilter('All');
                  setLocalSearch('');
                }}
                className="mt-5 px-5 py-2.5 rounded-lg bg-gold-400 text-ink-950 text-xs font-extrabold cursor-pointer"
              >
                Show All Office Supplies
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredItems.map((item, idx) => {
                const saved = wishlistIds.includes(item.id);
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
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2) }}
                    className="group bg-white rounded-2xl border border-amber-200/90 hover:border-amber-500 p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all"
                  >
                    <div>
                      <div className="relative mb-4">
                        {discountPct > 0 && (
                          <span className="absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 text-[10px] font-extrabold bg-gold-400 text-ink-950 rounded-full font-mono shadow-xs">
                            Save {discountPct}%
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleWishlist(item.id)}
                          aria-label={
                            saved
                              ? `Remove ${item.title} from wishlist`
                              : `Save ${item.title} to wishlist`
                          }
                          className="absolute top-2.5 right-2.5 z-20 w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/95 border border-amber-200 text-slate-600 hover:border-amber-500 transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              saved ? 'fill-amber-500 text-amber-500' : 'text-slate-500'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onInspectBook(item)}
                          aria-label={`Inspect ${item.title}`}
                          className="w-full text-left cursor-pointer"
                        >
                          <StationeryVisual item={item} />
                        </button>
                      </div>

                      <p className="text-[11px] font-bold text-amber-800 truncate">
                        {item.stationeryGroup} · {item.availability}
                      </p>

                      <h3 className="mt-1 font-display text-base font-bold text-ink-950 leading-snug line-clamp-2 min-h-[2.75rem]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 truncate">{item.author}</p>
                      <p className="mt-1 font-mono text-[11px] text-slate-400">
                        {item.publisher} · {item.edition}
                      </p>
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
                          <span>Add to Bag</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectBook(item)}
                          aria-label={`Details for ${item.title}`}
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
          )}

          {/* Corporate Bulk Supply & Custom Office Procurement Banner */}
          <div className="mt-12 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 border-2 border-amber-300 text-ink-950 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-amber-800 mb-1.5 inline-flex items-center gap-1.5">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>Corporate &amp; Office Procurement Desk</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-950">
                Supplying an Office, Factory, Bank, or Corporate Branch?
              </h2>
              <p className="mt-2 text-sm text-amber-950/80 leading-relaxed">
                Send your monthly stationery requisition list to Mr. Waqas Ali for formal
                corporate quotations, credit/PO terms, custom company-embossed notebooks, and
                scheduled pallet deliveries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenBulkQuote}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-ink-950 hover:bg-amber-900 text-gold-400 text-sm font-extrabold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Request Company Quotation</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('home')}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white hover:bg-amber-50 text-amber-950 border border-amber-400 text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Back to Bookstore</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
