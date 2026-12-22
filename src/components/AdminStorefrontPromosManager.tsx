import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { DEFAULT_STOREFRONT_PROMOS } from '../data/storefrontPromos';
import type {
  ComboDealConfig,
  GradeBundleConfig,
  MarqueeItem,
  StorefrontPromosConfig,
} from '../types/books';

interface AdminStorefrontPromosManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

type InnerTab = 'marquee' | 'combos' | 'grades';

export function AdminStorefrontPromosManager({
  adminToken,
  onUnauthorized,
}: AdminStorefrontPromosManagerProps) {
  const { allItems, applyStorefrontPromos } = useCatalog();
  const [innerTab, setInnerTab] = useState<InnerTab>('marquee');

  const [draft, setDraft] = useState<StorefrontPromosConfig>(DEFAULT_STOREFRONT_PROMOS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [activeComboIdx, setActiveComboIdx] = useState(0);
  const [comboSearch, setComboSearch] = useState('');

  const [activeGradeIdx, setActiveGradeIdx] = useState(0);
  const [gradeSearch, setGradeSearch] = useState('');

  const loadConfig = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/storefront-promos', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        throw new Error('Could not load marquee & bundle settings.');
      }
      const data = (await res.json()) as { storefrontPromos?: StorefrontPromosConfig };
      if (data.storefrontPromos) {
        setDraft(data.storefrontPromos);
        applyStorefrontPromos(data.storefrontPromos);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/storefront-promos', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { storefrontPromos?: StorefrontPromosConfig; error?: string };
      if (!res.ok || !data.storefrontPromos) {
        throw new Error(data.error || 'Could not save settings.');
      }
      setDraft(data.storefrontPromos);
      applyStorefrontPromos(data.storefrontPromos);
      setStatusMessage('Saved! Your Top Marquee, Combo Deals & Grade Bundles are now live.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    setConfirmReset(false);
    try {
      const res = await fetch('/api/admin/storefront-promos/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { storefrontPromos?: StorefrontPromosConfig; error?: string };
      if (!res.ok || !data.storefrontPromos) {
        throw new Error(data.error || 'Could not reset settings.');
      }
      setDraft(data.storefrontPromos);
      applyStorefrontPromos(data.storefrontPromos);
      setActiveComboIdx(0);
      setActiveGradeIdx(0);
      setStatusMessage('Restored default Top Marquee, Combo Deals & Grade Bundles.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setSaving(false);
    }
  };

  // ── Marquee Helpers ──
  const updateMarqueeItem = (idx: number, patch: Partial<MarqueeItem>) => {
    setDraft((prev) => ({
      ...prev,
      marquee: {
        ...prev.marquee,
        items: prev.marquee.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
      },
    }));
  };

  const addMarqueeItem = () => {
    setDraft((prev) => ({
      ...prev,
      marquee: {
        ...prev.marquee,
        items: [
          ...prev.marquee.items,
          {
            id: `mq_${Date.now()}`,
            highlight: 'New Update:',
            text: 'Type your announcement here',
            tone: 'gold',
          },
        ],
      },
    }));
  };

  const removeMarqueeItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      marquee: {
        ...prev.marquee,
        items: prev.marquee.items.filter((_, i) => i !== idx),
      },
    }));
  };

  const moveMarqueeItem = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const next = [...prev.marquee.items];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, marquee: { ...prev.marquee, items: next } };
    });
  };

  // ── Combo Helpers ──
  const activeCombo = draft.combos[activeComboIdx] ?? draft.combos[0];

  const updateCombo = (idx: number, patch: Partial<ComboDealConfig>) => {
    setDraft((prev) => ({
      ...prev,
      combos: prev.combos.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const addCombo = () => {
    const newCombo: ComboDealConfig = {
      id: `combo_${Date.now()}`,
      tag: 'Special Combo',
      title: 'New Book Combo',
      subtitle: 'Short description of why these books pair well together.',
      bookIds: allItems.filter((i) => i.studyLevel !== 'stationery').slice(0, 2).map((i) => i.id),
    };
    setDraft((prev) => {
      const next = [...prev.combos, newCombo];
      setActiveComboIdx(next.length - 1);
      return { ...prev, combos: next };
    });
  };

  const removeCombo = (idx: number) => {
    setDraft((prev) => {
      const next = prev.combos.filter((_, i) => i !== idx);
      setActiveComboIdx((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      return { ...prev, combos: next };
    });
  };

  const toggleComboBook = (idx: number, bookId: string) => {
    const current = draft.combos[idx];
    if (!current) return;
    const exists = current.bookIds.includes(bookId);
    const nextIds = exists
      ? current.bookIds.filter((id) => id !== bookId)
      : current.bookIds.length >= 6
        ? [...current.bookIds.slice(1), bookId]
        : [...current.bookIds, bookId];
    updateCombo(idx, { bookIds: nextIds });
  };

  // ── Grade Bundle Helpers ──
  const activeGrade = draft.gradeBundles[activeGradeIdx] ?? draft.gradeBundles[0];

  const updateGrade = (idx: number, patch: Partial<GradeBundleConfig>) => {
    setDraft((prev) => ({
      ...prev,
      gradeBundles: prev.gradeBundles.map((g, i) => (i === idx ? { ...g, ...patch } : g)),
    }));
  };

  const addGrade = () => {
    const newGrade: GradeBundleConfig = {
      id: `grade_${Date.now()}`,
      label: 'New School / Class Pack',
      shortLabel: 'New Class',
      description: 'Complete textbook and stationery essentials for this grade.',
      itemIds: allItems.slice(0, 3).map((i) => i.id),
    };
    setDraft((prev) => {
      const next = [...prev.gradeBundles, newGrade];
      setActiveGradeIdx(next.length - 1);
      return { ...prev, gradeBundles: next };
    });
  };

  const removeGrade = (idx: number) => {
    setDraft((prev) => {
      const next = prev.gradeBundles.filter((_, i) => i !== idx);
      setActiveGradeIdx((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      return { ...prev, gradeBundles: next };
    });
  };

  const toggleGradeItem = (idx: number, itemId: string) => {
    const current = draft.gradeBundles[idx];
    if (!current) return;
    const exists = current.itemIds.includes(itemId);
    const nextIds = exists
      ? current.itemIds.filter((id) => id !== itemId)
      : current.itemIds.length >= 16
        ? [...current.itemIds.slice(1), itemId]
        : [...current.itemIds, itemId];
    updateGrade(idx, { itemIds: nextIds });
  };

  const itemById = useMemo(() => new Map(allItems.map((i) => [i.id, i])), [allItems]);

  const filteredComboBooks = useMemo(() => {
    const booksOnly = allItems.filter((i) => i.studyLevel !== 'stationery');
    const q = comboSearch.trim().toLowerCase();
    if (!q) return booksOnly.slice(0, 24);
    return booksOnly
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allItems, comboSearch]);

  const filteredGradeItems = useMemo(() => {
    const q = gradeSearch.trim().toLowerCase();
    if (!q) return allItems.slice(0, 24);
    return allItems
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allItems, gradeSearch]);

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Top Marquee, Combo Deals &amp; Grade Bundles
            </h2>
            <p className="text-xs text-slate-500">
              Edit scrolling header messages, ready-made combos, and school book + stationery packs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadConfig()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleReset()}
                className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-500/25 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl px-4 py-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-4 py-3">
          {errorMessage}
        </div>
      )}

      {/* Inner Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'marquee' as InnerTab, label: `Top Marquee (${draft.marquee.items.length})`, icon: Type },
          { id: 'combos' as InnerTab, label: `Combo Deals (${draft.combos.length})`, icon: Layers },
          {
            id: 'grades' as InnerTab,
            label: `Grade Bundles (${draft.gradeBundles.length})`,
            icon: GraduationCap,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = innerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInnerTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-[#1890ff] text-white border-[#1890ff] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TOP MARQUEE */}
      {innerTab === 'marquee' && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-900">Show Moving Top Announcement Bar</p>
              <p className="text-xs text-slate-500">
                Toggle off anytime to hide the scrolling ticker above your main header.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.marquee.enabled}
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  marquee: { ...prev.marquee, enabled: !prev.marquee.enabled },
                }))
              }
              className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
                draft.marquee.enabled ? 'bg-[#1890ff]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  draft.marquee.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="max-w-sm">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Right-Side WhatsApp Label
            </label>
            <input
              type="text"
              maxLength={40}
              value={draft.marquee.whatsappLabel}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  marquee: { ...prev.marquee, whatsappLabel: e.target.value },
                }))
              }
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Scrolling Messages</h3>
              <button
                type="button"
                disabled={draft.marquee.items.length >= 12}
                onClick={addMarqueeItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1890ff] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Message</span>
              </button>
            </div>

            {draft.marquee.items.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Bold Highlight
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={item.highlight ?? ''}
                    onChange={(e) => updateMarqueeItem(idx, { highlight: e.target.value })}
                    placeholder="e.g., Free Delivery"
                    className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Message Text
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={item.text}
                    onChange={(e) => updateMarqueeItem(idx, { text: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Color
                  </label>
                  <select
                    value={item.tone}
                    onChange={(e) =>
                      updateMarqueeItem(idx, { tone: e.target.value as MarqueeItem['tone'] })
                    }
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1890ff] cursor-pointer"
                  >
                    <option value="gold">Gold</option>
                    <option value="blue">Light Blue</option>
                    <option value="plain">White</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex items-end justify-end gap-1 pt-4 md:pt-4">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveMarqueeItem(idx, -1)}
                    aria-label="Move up"
                    className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.marquee.items.length - 1}
                    onClick={() => moveMarqueeItem(idx, 1)}
                    aria-label="Move down"
                    className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={draft.marquee.items.length <= 1}
                    onClick={() => removeMarqueeItem(idx)}
                    aria-label="Delete message"
                    className="p-2 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: COMBO DEALS */}
      {innerTab === 'combos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 bg-white rounded-2xl p-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between px-1 pb-1">
              <h3 className="text-sm font-bold text-slate-900">Your Combos</h3>
              <button
                type="button"
                disabled={draft.combos.length >= 12}
                onClick={addCombo}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1890ff] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
            {draft.combos.map((combo, idx) => (
              <button
                key={combo.id}
                type="button"
                onClick={() => setActiveComboIdx(idx)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  idx === activeComboIdx
                    ? 'bg-blue-50 border-[#1890ff] ring-1 ring-[#1890ff]'
                    : 'bg-slate-50 border-slate-200 hover:bg-white'
                }`}
              >
                <p className="text-[10px] font-bold uppercase text-[#1890ff]">{combo.tag}</p>
                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{combo.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{combo.bookIds.length} books</p>
              </button>
            ))}
          </div>

          {activeCombo && (
            <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Edit Combo Deal</h3>
                <button
                  type="button"
                  onClick={() => removeCombo(activeComboIdx)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Combo</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tag Badge</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={activeCombo.tag}
                    onChange={(e) => updateCombo(activeComboIdx, { tag: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Combo Title</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={activeCombo.title}
                    onChange={(e) => updateCombo(activeComboIdx, { title: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Subtitle</label>
                <input
                  type="text"
                  maxLength={240}
                  value={activeCombo.subtitle}
                  onChange={(e) => updateCombo(activeComboIdx, { subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    Included Books ({activeCombo.bookIds.length}/6 — minimum 2)
                  </p>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={comboSearch}
                      onChange={(e) => setComboSearch(e.target.value)}
                      placeholder="Search books..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeCombo.bookIds.map((id) => {
                    const b = itemById.get(id);
                    if (!b) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleComboBook(activeComboIdx, id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1890ff] text-white text-[11px] font-bold hover:bg-rose-600 cursor-pointer"
                      >
                        <span className="max-w-[160px] truncate">{b.title}</span>
                        <span>×</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {filteredComboBooks.map((book) => {
                    const selected = activeCombo.bookIds.includes(book.id);
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => toggleComboBook(activeComboIdx, book.id)}
                        className={`text-left p-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                          selected
                            ? 'border-[#1890ff] bg-blue-50'
                            : 'border-slate-200 bg-slate-50 hover:bg-white'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#1890ff] border-[#1890ff] text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{book.title}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            Rs. {book.pricePkr.toLocaleString()}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GRADE BUNDLES */}
      {innerTab === 'grades' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 bg-white rounded-2xl p-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between px-1 pb-1">
              <h3 className="text-sm font-bold text-slate-900">Grade Packs</h3>
              <button
                type="button"
                disabled={draft.gradeBundles.length >= 10}
                onClick={addGrade}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1890ff] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
            {draft.gradeBundles.map((grade, idx) => (
              <button
                key={grade.id}
                type="button"
                onClick={() => setActiveGradeIdx(idx)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  idx === activeGradeIdx
                    ? 'bg-blue-50 border-[#1890ff] ring-1 ring-[#1890ff]'
                    : 'bg-slate-50 border-slate-200 hover:bg-white'
                }`}
              >
                <p className="text-[10px] font-bold uppercase text-[#1890ff]">{grade.shortLabel}</p>
                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{grade.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{grade.itemIds.length} items</p>
              </button>
            ))}
          </div>

          {activeGrade && (
            <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Edit School / Grade Pack</h3>
                <button
                  type="button"
                  onClick={() => removeGrade(activeGradeIdx)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Pack</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tab Button Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={activeGrade.shortLabel}
                    onChange={(e) => updateGrade(activeGradeIdx, { shortLabel: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pack Title</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={activeGrade.label}
                    onChange={(e) => updateGrade(activeGradeIdx, { label: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  maxLength={240}
                  value={activeGrade.description}
                  onChange={(e) => updateGrade(activeGradeIdx, { description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    Books &amp; Stationery Items ({activeGrade.itemIds.length}/16)
                  </p>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={gradeSearch}
                      onChange={(e) => setGradeSearch(e.target.value)}
                      placeholder="Search books or stationery..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeGrade.itemIds.map((id) => {
                    const item = itemById.get(id);
                    if (!item) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleGradeItem(activeGradeIdx, id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white text-[11px] font-bold hover:bg-rose-600 cursor-pointer ${
                          item.studyLevel === 'stationery' ? 'bg-amber-500' : 'bg-[#1890ff]'
                        }`}
                      >
                        <span className="max-w-[160px] truncate">{item.title}</span>
                        <span>×</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {filteredGradeItems.map((item) => {
                    const selected = activeGrade.itemIds.includes(item.id);
                    const isStat = item.studyLevel === 'stationery';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleGradeItem(activeGradeIdx, item.id)}
                        className={`text-left p-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                          selected
                            ? 'border-[#1890ff] bg-blue-50'
                            : 'border-slate-200 bg-slate-50 hover:bg-white'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#1890ff] border-[#1890ff] text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {item.title}
                            </p>
                            {isStat && (
                              <span className="text-[9px] font-bold px-1 rounded bg-amber-100 text-amber-900 shrink-0">
                                Stat
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono">
                            Rs. {item.pricePkr.toLocaleString()}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
