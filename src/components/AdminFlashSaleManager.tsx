import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  RefreshCw,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { FlashSaleConfig } from '../types/books';

interface AdminFlashSaleManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    return toLocalDateTimeInput(fallback.toISOString());
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminFlashSaleManager({
  adminToken,
  onUnauthorized,
}: AdminFlashSaleManagerProps) {
  const { allItems, applyFlashSale } = useCatalog();

  const [enabled, setEnabled] = useState(true);
  const [badgeText, setBadgeText] = useState('DEAL OF THE WEEK · LIMITED STOCK');
  const [title, setTitle] = useState('Flash Sale: Best-Selling Academic & Novel Editions');
  const [subtitle, setSubtitle] = useState(
    'Lock in special PKR pricing on top Cambridge O Level, Medical, and Urdu Novel titles before the countdown hits zero.'
  );
  const [discountLabel, setDiscountLabel] = useState('UP TO 20% OFF');
  const [endDateInput, setEndDateInput] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString())
  );
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [bookSearch, setBookSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadConfig = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/flash-sale', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        throw new Error('Could not load Flash Sale settings.');
      }
      const data = (await res.json()) as { flashSale?: FlashSaleConfig };
      if (data.flashSale) {
        const c = data.flashSale;
        setEnabled(Boolean(c.enabled));
        setBadgeText(c.badgeText);
        setTitle(c.title);
        setSubtitle(c.subtitle);
        setDiscountLabel(c.discountLabel);
        setEndDateInput(toLocalDateTimeInput(c.endDateIso));
        setSelectedBookIds(Array.isArray(c.bookIds) ? c.bookIds : []);
        applyFlashSale(c);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load Flash Sale settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const applyQuickPreset = (hoursFromNow: number) => {
    const nextIso = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
    setEndDateInput(toLocalDateTimeInput(nextIso));
  };

  const toggleBookSelection = (bookId: string) => {
    setSelectedBookIds((prev) => {
      if (prev.includes(bookId)) {
        return prev.filter((id) => id !== bookId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), bookId];
      }
      return [...prev, bookId];
    });
  };

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    const list = allItems.filter((item) => item.studyLevel !== 'stationery');
    if (!q) return list.slice(0, 24);
    return list
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allItems, bookSearch]);

  const selectedBookItems = useMemo(() => {
    const byId = new Map(allItems.map((i) => [i.id, i]));
    return selectedBookIds.map((id) => byId.get(id)).filter((i): i is NonNullable<typeof i> => Boolean(i));
  }, [allItems, selectedBookIds]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const parsedDate = new Date(endDateInput);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new Error('Please choose a valid end date and time.');
      }
      const res = await fetch('/api/admin/flash-sale', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          enabled,
          badgeText: badgeText.trim(),
          title: title.trim(),
          subtitle: subtitle.trim(),
          discountLabel: discountLabel.trim(),
          endDateIso: parsedDate.toISOString(),
          bookIds: selectedBookIds,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { flashSale?: FlashSaleConfig; error?: string };
      if (!res.ok || !data.flashSale) {
        throw new Error(data.error || 'Could not save Flash Sale settings.');
      }
      applyFlashSale(data.flashSale);
      setStatusMessage('Flash Sale banner saved and updated live on your storefront!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Flash Sale &amp; Countdown Timer</h2>
            <p className="text-xs text-slate-500">
              Control your Deal of the Week banner, live countdown timer, and featured deal books.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadConfig()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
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

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100 space-y-6"
      >
        {/* Enable Toggle */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <p className="text-sm font-bold text-slate-900">Show Flash Sale Banner on Homepage</p>
            <p className="text-xs text-slate-500">
              Toggle off anytime to hide the countdown shelf without losing your saved books.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((prev) => !prev)}
            className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
              enabled ? 'bg-[#1890ff]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Text Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Badge Text</label>
            <input
              type="text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              maxLength={80}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Discount Pill</label>
            <input
              type="text"
              value={discountLabel}
              onChange={(e) => setDiscountLabel(e.target.value)}
              maxLength={40}
              placeholder="e.g., UP TO 20% OFF"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Headline</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            required
            className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Short Description</label>
          <textarea
            rows={2}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            maxLength={320}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
          />
        </div>

        {/* Countdown Date & Quick Presets */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Clock className="w-3.5 h-3.5 text-[#1890ff]" />
            <span>Countdown Ends On</span>
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="datetime-local"
              value={endDateInput}
              onChange={(e) => setEndDateInput(e.target.value)}
              required
              className="px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
            {[
              { label: '+24 Hours', hours: 24 },
              { label: '+3 Days', hours: 72 },
              { label: '+7 Days', hours: 168 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyQuickPreset(preset.hours)}
                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1890ff] text-xs font-bold cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Books Picker */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Featured Deal Books ({selectedBookIds.length}/4)
              </h3>
              <p className="text-xs text-slate-500">
                Click up to 4 books to highlight inside the Flash Sale banner.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Search books..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
              />
            </div>
          </div>

          {selectedBookItems.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedBookItems.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => toggleBookSelection(book.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1890ff] text-white text-xs font-bold cursor-pointer hover:bg-rose-600 transition-colors"
                >
                  <span className="max-w-[180px] truncate">{book.title}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredBooks.map((book) => {
              const selected = selectedBookIds.includes(book.id);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => toggleBookSelection(book.id)}
                  className={`text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                    selected
                      ? 'border-[#1890ff] bg-blue-50 ring-1 ring-[#1890ff]'
                      : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#1890ff] border-[#1890ff] text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{book.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      Rs. {book.pricePkr.toLocaleString()}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-500/25 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Flash Sale Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
