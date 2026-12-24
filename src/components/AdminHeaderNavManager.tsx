import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  PanelTop,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { ALL_CATEGORIES } from '../data/catalog';
import { DEFAULT_HEADER_NAV } from '../data/headerNav';
import type {
  BookCategory,
  HeaderLevelAccentTone,
  HeaderNavConfig,
  HeaderNavLinkConfig,
} from '../types/books';

interface AdminHeaderNavManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

const ACCENT_OPTIONS: { id: HeaderLevelAccentTone; label: string; swatch: string }[] = [
  { id: 'royal', label: 'Royal Blue', swatch: 'bg-royal-700' },
  { id: 'gold', label: 'Golden', swatch: 'bg-gold-400' },
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-600' },
  { id: 'navy', label: 'Deep Navy', swatch: 'bg-navy-900' },
];

const QUICK_TEMPLATES: {
  label: string;
  shortLabel: string;
  kicker: string;
  description: string;
  accentTone: HeaderLevelAccentTone;
  categories: BookCategory[];
}[] = [
  {
    label: 'Matric & FSc Books',
    shortLabel: 'Matric/FSc',
    kicker: 'Sindh, Punjab & Federal Board · Grades 9–12',
    description:
      'Complete textbooks, solved past papers, and science/arts guides for Matriculation and Intermediate (FSc / ICS / ICom) students across Pakistan.',
    accentTone: 'royal',
    categories: ['School and College Textbooks'],
  },
  {
    label: 'CSS / PMS Prep',
    shortLabel: 'CSS / PMS',
    kicker: 'Competitive Exam & Civil Services Preparation',
    description:
      'Recommended reference books, current affairs guides, essay collections, and general knowledge editions for CSS, PMS, and PCS candidates.',
    accentTone: 'navy',
    categories: ['General Knowledge and Reference Books'],
  },
  {
    label: 'Law & Judiciary',
    shortLabel: 'Law Books',
    kicker: 'LLB, Bar Exams & Corporate Legal Practice',
    description:
      'Authoritative textbooks, case law digests, and international jurisprudence titles for law students, advocates, and chambers.',
    accentTone: 'gold',
    categories: ['Law Books'],
  },
  {
    label: 'IT & Programming',
    shortLabel: 'IT & CS',
    kicker: 'Software Engineering, AI, Algorithms & Certifications',
    description:
      'Up-to-date computer science, programming, networking, and data science books for university cohorts and professionals.',
    accentTone: 'emerald',
    categories: ['Computer Science and IT Books'],
  },
];

function slugifyLevelId(label: string): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `lvl_${base || 'level'}_${rand}`;
}

export function AdminHeaderNavManager({
  adminToken,
  onUnauthorized,
}: AdminHeaderNavManagerProps) {
  const { allItems, headerNav, applyHeaderNav } = useCatalog();
  const [items, setItems] = useState<HeaderNavLinkConfig[]>(() =>
    headerNav.items.map((item) => ({
      ...item,
      ...(item.categories ? { categories: [...item.categories] } : {}),
      ...(item.bookIds ? { bookIds: [...item.bookIds] } : {}),
    }))
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bookSearch, setBookSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [newTabOpen, setNewTabOpen] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newShortLabel, setNewShortLabel] = useState('');
  const [newKicker, setNewKicker] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTone, setNewTone] = useState<HeaderLevelAccentTone>('royal');
  const [newCategories, setNewCategories] = useState<BookCategory[]>([]);

  useEffect(() => {
    setItems(
      headerNav.items.map((item) => ({
        ...item,
        ...(item.categories ? { categories: [...item.categories] } : {}),
        ...(item.bookIds ? { bookIds: [...item.bookIds] } : {}),
      }))
    );
  }, [headerNav]);

  const editingItem = useMemo(
    () => items.find((item) => item.id === editingId) ?? null,
    [items, editingId]
  );

  const filteredPickerBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return allItems
      .filter((book) => {
        if (!q) return true;
        return (
          book.title.toLowerCase().includes(q) ||
          book.author.toLowerCase().includes(q) ||
          book.category.toLowerCase().includes(q) ||
          book.isbn.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [allItems, bookSearch]);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const updateItem = (id: string, patch: Partial<HeaderNavLinkConfig>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const toggleCategoryOnItem = (itemId: string, category: BookCategory) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const current = item.categories ?? [];
        const next = current.includes(category)
          ? current.filter((c) => c !== category)
          : [...current, category];
        return { ...item, categories: next };
      })
    );
  };

  const toggleBookOnItem = (itemId: string, bookId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const current = item.bookIds ?? [];
        const next = current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId];
        return { ...item, bookIds: next };
      })
    );
  };

  const handleDeleteCustom = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleAddNewLevel = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = newLabel.trim();
    if (cleanLabel.length < 2) {
      setStatusMsg({ type: 'err', text: 'Please enter a header name (at least 2 characters).' });
      return;
    }
    const cleanShort = newShortLabel.trim() || cleanLabel.slice(0, 18);
    const created: HeaderNavLinkConfig = {
      id: slugifyLevelId(cleanLabel),
      label: cleanLabel.slice(0, 40),
      shortLabel: cleanShort.slice(0, 24),
      enabled: true,
      isCustom: true,
      accentTone: newTone,
      kicker:
        newKicker.trim().slice(0, 140) || `Curated ${cleanLabel} Collection · Authentic Editions`,
      description:
        newDescription.trim().slice(0, 320) ||
        `Browse verified ${cleanLabel} titles with nationwide Cash on Delivery inside Pakistan and worldwide WhatsApp ordering.`,
      categories: newCategories,
      bookIds: [],
    };

    setItems((prev) => {
      const next = [...prev];
      const stIdx = next.findIndex((i) => i.id === 'stationery');
      if (stIdx >= 0) {
        next.splice(stIdx, 0, created);
      } else {
        next.push(created);
      }
      return next;
    });
    setEditingId(created.id);
    setNewTabOpen(false);
    setNewLabel('');
    setNewShortLabel('');
    setNewKicker('');
    setNewDescription('');
    setNewTone('royal');
    setNewCategories([]);
    setStatusMsg({
      type: 'ok',
      text: `Added "${created.label}" — click "Save Header Layout" to publish it live on the website.`,
    });
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setNewLabel(tpl.label);
    setNewShortLabel(tpl.shortLabel);
    setNewKicker(tpl.kicker);
    setNewDescription(tpl.description);
    setNewTone(tpl.accentTone);
    setNewCategories(tpl.categories);
    setNewTabOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/header-nav', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ items }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { headerNav?: HeaderNavConfig; error?: string };
      if (!res.ok || !data.headerNav) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save header layout.' });
        return;
      }
      applyHeaderNav(data.headerNav);
      setStatusMsg({
        type: 'ok',
        text: 'Header navigation saved! Your live website header is now updated.',
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while saving header navigation.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/header-nav/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { headerNav?: HeaderNavConfig; error?: string };
      if (!res.ok || !data.headerNav) {
        setStatusMsg({ type: 'err', text: data.error || 'Unable to reset header tabs.' });
        return;
      }
      applyHeaderNav(data.headerNav);
      setEditingId(null);
      setStatusMsg({
        type: 'ok',
        text: 'Header tabs restored to default layout.',
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while resetting header tabs.' });
    } finally {
      setResetting(false);
    }
  };

  const countMatchingBooks = (item: HeaderNavLinkConfig) => {
    if (!item.isCustom) return null;
    const catSet = new Set(item.categories ?? []);
    const idSet = new Set(item.bookIds ?? []);
    return allItems.filter((b) => idSet.has(b.id) || catSet.has(b.category)).length;
  };

  return (
    <div className="space-y-6">
      {/* Top Action Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-royal-700 text-xs font-bold uppercase tracking-wider">
              <PanelTop className="w-4 h-4" aria-hidden="true" />
              <span>Storefront Navigation</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Header Tabs &amp; Custom Book Levels
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
              Add new header tabs for any book level (Matric/FSc, CSS/PMS, Law, IT, Grade 1–8),
              rename or reorder existing links, hide tabs you do not need, and link books by
              category or hand-picked titles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNewTabOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add New Level Tab</span>
            </button>
            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={resetting || saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{resetting ? 'Resetting...' : 'Reset Default'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || resetting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-700 hover:bg-navy-900 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Header Layout'}</span>
            </button>
          </div>
        </div>

        {/* Live Header Strip Preview */}
        <div className="rounded-xl overflow-hidden border border-navy-900/15">
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>Live Header Bar Preview (Visible Tabs Only)</span>
            <span>{items.filter((i) => i.enabled).length} visible</span>
          </div>
          <div className="bg-royal-700 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
            {items
              .filter((i) => i.enabled)
              .map((item) => (
                <span
                  key={item.id}
                  className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap shrink-0 font-semibold ${
                    item.id === 'stationery'
                      ? 'bg-gold-400 text-ink-950 font-extrabold'
                      : item.isCustom
                        ? 'bg-white/15 text-gold-300 border border-gold-400/50'
                        : 'text-white/95'
                  }`}
                >
                  {item.shortLabel || item.label}
                </span>
              ))}
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <span>{statusMsg.text}</span>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              aria-label="Dismiss message"
              className="p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Add New Custom Level Form */}
      {newTabOpen && (
        <form
          onSubmit={handleAddNewLevel}
          className="bg-white rounded-2xl border-2 border-gold-400 p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Create a New Header Book Level
              </h3>
              <p className="text-xs text-slate-500">
                Pick a quick preset or fill in your own level name below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewTabOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close new level form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-gold-500" />
              Quick Presets:
            </span>
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-2.5 py-1 rounded-lg bg-surface-soft hover:bg-gold-100 border border-blue-200 text-royal-700 text-[11px] font-semibold cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Full Level Name *
              </label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Matric & FSc Books"
                maxLength={40}
                required
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Short Header Label
              </label>
              <input
                type="text"
                value={newShortLabel}
                onChange={(e) => setNewShortLabel(e.target.value)}
                placeholder="e.g. Matric/FSc"
                maxLength={24}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Page Banner Color
              </label>
              <div className="flex items-center gap-1.5">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewTone(opt.id)}
                    className={`flex-1 px-2 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      newTone === opt.id
                        ? 'border-ink-950 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${opt.swatch}`} />
                    <span className="hidden xl:inline">{opt.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Subtitle / Kicker
              </label>
              <input
                type="text"
                value={newKicker}
                onChange={(e) => setNewKicker(e.target.value)}
                placeholder="e.g. Sindh, Punjab & Federal Board Textbooks"
                maxLength={140}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Page Description
              </label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Short intro shown at the top of the new level page"
                maxLength={320}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold text-slate-600 mb-1.5">
              Auto-include Books from Categories (optional — you can also hand-pick books after adding)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const active = newCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setNewCategories((prev) =>
                        prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                      active
                        ? 'bg-royal-700 text-white border-royal-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setNewTabOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-700 hover:bg-navy-900 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Tab to List</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing & Custom Header Tabs List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={`${editingItem ? 'xl:col-span-7' : 'xl:col-span-12'} space-y-2.5`}>
          {items.map((item, idx) => {
            const isBuiltInHome = item.id === 'home';
            const matchCount = countMatchingBooks(item);
            const isSelected = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-3.5 sm:p-4 shadow-xs transition-colors ${
                  isSelected
                    ? 'border-royal-600 ring-2 ring-blue-100'
                    : item.enabled
                      ? 'border-slate-200'
                      : 'border-slate-200 opacity-65 bg-slate-50'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  {/* Reorder Buttons */}
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.label} up`}
                      className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3 text-slate-600" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${item.label} down`}
                      className="p-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3 text-slate-600" />
                    </button>
                  </div>

                  {/* Labels */}
                  <div className="flex-1 min-w-[220px] grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Full Name {item.isCustom ? '(Custom Level)' : '(Built-in)'}
                      </span>
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => updateItem(item.id, { label: e.target.value })}
                        maxLength={40}
                        className="mt-0.5 w-full px-2.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-slate-200 focus:outline-none focus:border-royal-600"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Header Short Label
                      </span>
                      <input
                        type="text"
                        value={item.shortLabel}
                        onChange={(e) => updateItem(item.id, { shortLabel: e.target.value })}
                        maxLength={24}
                        className="mt-0.5 w-full px-2.5 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-royal-600"
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => setEditingId(isSelected ? null : item.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          isSelected
                            ? 'bg-royal-700 text-white border-royal-700'
                            : 'bg-blue-50 text-royal-700 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        Books ({matchCount ?? 0})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { enabled: !item.enabled })}
                      disabled={isBuiltInHome}
                      title={
                        isBuiltInHome
                          ? 'Home tab is always visible'
                          : item.enabled
                            ? 'Hide from header'
                            : 'Show in header'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-40 ${
                        item.enabled
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {item.enabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(item.id)}
                        aria-label={`Delete ${item.label}`}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {items.length === DEFAULT_HEADER_NAV.items.length && (
            <p className="text-xs text-slate-500 px-1 pt-1">
              Tip: Click <strong>Add New Level Tab</strong> above to create extra header sections
              like Matric/FSc, CSS/PMS, Law, or Engineering.
            </p>
          )}
        </div>

        {/* Custom Level Content & Book Picker Drawer */}
        {editingItem && editingItem.isCustom && (
          <div className="xl:col-span-5 bg-white rounded-2xl border border-blue-200 p-4 sm:p-5 shadow-sm space-y-4 sticky top-24">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-royal-700">
                  Configure Custom Level Page
                </p>
                <h3 className="text-base font-bold text-slate-900">{editingItem.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close level editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Page Subtitle / Kicker
                </label>
                <input
                  type="text"
                  value={editingItem.kicker ?? ''}
                  onChange={(e) => updateItem(editingItem.id, { kicker: e.target.value })}
                  maxLength={140}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editingItem.description ?? ''}
                  onChange={(e) => updateItem(editingItem.id, { description: e.target.value })}
                  maxLength={320}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Banner Color
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateItem(editingItem.id, { accentTone: opt.id })}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        (editingItem.accentTone ?? 'royal') === opt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${opt.swatch}`} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold text-slate-600 mb-1.5">
                Include Categories ({editingItem.categories?.length ?? 0} selected)
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                {ALL_CATEGORIES.map((cat) => {
                  const active = (editingItem.categories ?? []).includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategoryOnItem(editingItem.id, cat)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                        active
                          ? 'bg-royal-700 text-white border-royal-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-600">
                  Hand-Pick Specific Books ({editingItem.bookIds?.length ?? 0} picked)
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Search title, author, ISBN..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-royal-600"
                />
              </div>
              <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {filteredPickerBooks.map((book) => {
                  const checked = (editingItem.bookIds ?? []).includes(book.id);
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => toggleBookOnItem(editingItem.id, book.id)}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                        checked ? 'bg-blue-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{book.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {book.author} · Rs. {book.pricePkr.toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-royal-700 border-royal-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
