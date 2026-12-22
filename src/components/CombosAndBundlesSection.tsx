import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  GraduationCap,
  Layers,
  PackagePlus,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { BookItem } from '../types/books';
import { BookCover } from './BookCover';

interface CombosAndBundlesSectionProps {
  onAddBundleToCart: (items: BookItem[], label: string) => void;
  onInspectBook: (book: BookItem) => void;
}

function computeTotals(items: BookItem[]) {
  const totalPkr = items.reduce((sum, item) => sum + item.pricePkr, 0);
  const mrpPkr = items.reduce(
    (sum, item) => sum + (item.originalPricePkr && item.originalPricePkr > item.pricePkr ? item.originalPricePkr : item.pricePkr),
    0
  );
  const savingsPkr = Math.max(0, mrpPkr - totalPkr);
  return { totalPkr, mrpPkr, savingsPkr };
}

export function CombosAndBundlesSection({
  onAddBundleToCart,
  onInspectBook,
}: CombosAndBundlesSectionProps) {
  const { allItems, storefrontPromos } = useCatalog();
  const comboDefs = storefrontPromos.combos;
  const gradeDefs = storefrontPromos.gradeBundles;

  const [activeTab, setActiveTab] = useState<'combos' | 'builder'>('combos');
  const [selectedGradeId, setSelectedGradeId] = useState<string>(gradeDefs[0]?.id ?? '');
  const [excludedIds, setExcludedIds] = useState<Record<string, boolean>>({});

  const itemById = useMemo(() => new Map(allItems.map((item) => [item.id, item])), [allItems]);

  const resolvedCombos = useMemo(
    () =>
      comboDefs
        .map((combo) => {
          const items = combo.bookIds
            .map((id) => itemById.get(id))
            .filter((item): item is BookItem => Boolean(item));
          return { ...combo, items, ...computeTotals(items) };
        })
        .filter((combo) => combo.items.length >= 2),
    [comboDefs, itemById]
  );

  const currentGrade = useMemo(
    () => gradeDefs.find((g) => g.id === selectedGradeId) ?? gradeDefs[0],
    [gradeDefs, selectedGradeId]
  );

  const gradeItems = useMemo(
    () =>
      currentGrade
        ? currentGrade.itemIds
            .map((id) => itemById.get(id))
            .filter((item): item is BookItem => Boolean(item))
        : [],
    [currentGrade, itemById]
  );

  const selectedGradeItems = useMemo(
    () =>
      currentGrade
        ? gradeItems.filter((item) => !excludedIds[`${currentGrade.id}:${item.id}`])
        : [],
    [gradeItems, excludedIds, currentGrade]
  );

  const gradeTotals = useMemo(() => computeTotals(selectedGradeItems), [selectedGradeItems]);

  if (resolvedCombos.length === 0 && gradeDefs.length === 0) {
    return null;
  }

  const toggleGradeItem = (itemId: string) => {
    if (!currentGrade) return;
    const key = `${currentGrade.id}:${itemId}`;
    setExcludedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section
      id="combos-bundles"
      aria-label="Combo Deals and School Bundle Builder"
      className="py-12 sm:py-16 bg-surface-soft border-y border-blue-200/70"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Mode Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400 text-ink-950 text-[11px] font-extrabold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Buy Together &amp; Save
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-950 tracking-tight">
              Combo Deals &amp; School Bundle Builder
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Grab ready-made bestselling combos or customize a complete grade set with books and
              stationery essentials — add everything to your bag in one click.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Bundle view selector"
            className="inline-flex p-1.5 rounded-xl bg-surface-elevated border border-blue-200 shadow-xs shrink-0 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'combos'}
              onClick={() => setActiveTab('combos')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'combos'
                  ? 'bg-royal-700 text-white shadow-sm'
                  : 'text-ink-950 hover:bg-surface-soft'
              }`}
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Combo Deals</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'builder'}
              onClick={() => setActiveTab('builder')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'builder'
                  ? 'bg-royal-700 text-white shadow-sm'
                  : 'text-ink-950 hover:bg-surface-soft'
              }`}
            >
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>School Bundle Builder</span>
            </button>
          </div>
        </div>

        {activeTab === 'combos' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {resolvedCombos.map((combo) => (
              <article
                key={combo.id}
                className="bg-surface-elevated rounded-2xl border border-royal-700/25 hover:border-royal-700/60 p-5 sm:p-6 shadow-md card-3d-surface flex flex-col justify-between gap-5 transition-all"
              >
                <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                  {/* Overlapping 3D Cover Stack */}
                  <div className="flex items-center justify-center shrink-0 pr-3">
                    {combo.items.map((book, idx) => (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => onInspectBook(book)}
                        aria-label={`View ${book.title}`}
                        className={`w-20 sm:w-24 cursor-pointer transition-transform hover:-translate-y-1 hover:z-30 ${
                          idx > 0 ? '-ml-9 sm:-ml-10' : ''
                        }`}
                        style={{ zIndex: combo.items.length - idx }}
                      >
                        <BookCover book={book} />
                      </button>
                    ))}
                  </div>

                  {/* Combo Details */}
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-royal-700/10 text-royal-700 text-[11px] font-bold uppercase tracking-wide">
                        {combo.tag}
                      </span>
                      {combo.savingsPkr > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-gold-400 text-ink-950 text-[11px] font-extrabold">
                          Save Rs. {combo.savingsPkr.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-bold text-ink-950">
                      {combo.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {combo.subtitle}
                    </p>

                    <ul className="mt-3 space-y-1 text-left">
                      {combo.items.map((book) => (
                        <li
                          key={book.id}
                          className="flex items-center gap-1.5 text-xs text-slate-700 truncate"
                        >
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-royal-700 shrink-0"
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => onInspectBook(book)}
                            className="truncate hover:text-royal-700 hover:underline cursor-pointer"
                          >
                            {book.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Price + One-Click Action */}
                <div className="pt-4 border-t border-blue-200/70 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      Bundle Total ({combo.items.length} Books)
                    </p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="font-mono text-xl font-extrabold text-royal-700 tabular-nums">
                        Rs. {combo.totalPkr.toLocaleString()}
                      </span>
                      {combo.savingsPkr > 0 && (
                        <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                          Rs. {combo.mrpPkr.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddBundleToCart(combo.items, combo.title)}
                    className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-ink-950 hover:bg-royal-700 text-gold-400 hover:text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>Add Combo to Bag</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : currentGrade ? (
          <div className="bg-surface-elevated rounded-2xl border border-royal-700/25 shadow-lg overflow-hidden">
            {/* Level Selector Tabs */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-navy-900 to-royal-700 flex flex-wrap items-center gap-2">
              {gradeDefs.map((grade) => {
                const active = grade.id === currentGrade.id;
                return (
                  <button
                    key={grade.id}
                    type="button"
                    onClick={() => setSelectedGradeId(grade.id)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-gold-400 text-ink-950 shadow-sm'
                        : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                    }`}
                  >
                    {grade.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Item Checkboxes */}
              <div className="lg:col-span-8 p-5 sm:p-6">
                <div className="mb-4">
                  <h3 className="font-display text-xl font-bold text-ink-950">
                    {currentGrade.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {currentGrade.description} Uncheck any item you already own.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {gradeItems.map((item) => {
                    const checked = !excludedIds[`${currentGrade.id}:${item.id}`];
                    const isStationery = item.studyLevel === 'stationery';
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl p-3 border transition-all flex items-center gap-3 ${
                          checked
                            ? 'border-royal-700/50 bg-surface-card shadow-xs'
                            : 'border-slate-200 bg-slate-50 opacity-65'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleGradeItem(item.id)}
                          aria-pressed={checked}
                          aria-label={`${checked ? 'Remove' : 'Include'} ${item.title}`}
                          className={`w-6 h-6 rounded-md border-2 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            checked
                              ? 'bg-royal-700 border-royal-700 text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                isStationery
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-blue-100 text-royal-700'
                              }`}
                            >
                              {isStationery ? 'Stationery' : 'Book'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspectBook(item)}
                            className="text-left text-xs font-bold text-ink-950 hover:text-royal-700 line-clamp-1 mt-0.5 cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <p className="font-mono text-xs font-semibold text-royal-700 tabular-nums">
                            Rs. {item.pricePkr.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Summary Panel */}
              <div className="lg:col-span-4 bg-surface-card border-t lg:border-t-0 lg:border-l border-blue-200/80 p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-royal-700 font-bold text-xs uppercase tracking-wider">
                    <PackagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>Your Custom Set</span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Selected Items</span>
                      <span className="font-mono font-bold text-ink-950 tabular-nums">
                        {selectedGradeItems.length} / {gradeItems.length}
                      </span>
                    </div>
                    {gradeTotals.savingsPkr > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Standard MRP</span>
                        <span className="font-mono text-slate-400 line-through tabular-nums">
                          Rs. {gradeTotals.mrpPkr.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {gradeTotals.savingsPkr > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Bundle Savings</span>
                        <span className="px-2 py-0.5 rounded-full bg-gold-400 text-ink-950 font-mono text-xs font-extrabold tabular-nums">
                          -Rs. {gradeTotals.savingsPkr.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="pt-3 border-t border-blue-200 flex items-baseline justify-between">
                      <span className="font-bold text-ink-950">Set Total</span>
                      <span className="font-mono text-2xl font-extrabold text-royal-700 tabular-nums">
                        Rs. {gradeTotals.totalPkr.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                      gradeTotals.totalPkr >= 10000
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-50 text-navy-900 border border-blue-200'
                    }`}
                  >
                    <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {gradeTotals.totalPkr >= 10000
                        ? 'Unlocked: FREE Nationwide Delivery!'
                        : `Add Rs. ${(10000 - gradeTotals.totalPkr).toLocaleString()} more for FREE delivery.`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedGradeItems.length === 0}
                  onClick={() => onAddBundleToCart(selectedGradeItems, currentGrade.label)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-ink-950 hover:bg-royal-700 disabled:bg-slate-300 disabled:text-slate-500 text-gold-400 hover:text-white text-sm font-bold shadow-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Add {selectedGradeItems.length} Items to Bag
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
