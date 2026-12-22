import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ImagePlus,
  Megaphone,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { PromoPopupConfig, PromoTheme, StorePage } from '../types/books';
import { OffersPopupModal, PromoPopupCard } from './OffersPopupModal';

interface AdminPromoManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

const DEFAULT_DRAFT: PromoPopupConfig = {
  enabled: true,
  badgeText: 'SEASON SPECIAL OFFER · 2026',
  title: 'Up to 25% Off Cambridge, Medical & Novels Bundles!',
  subtitle:
    'Shop authentic O/A Level textbooks, MBBS & BSN Nursing editions, bestselling novels, and corporate stationery with Cash on Delivery & FREE nationwide shipping above Rs. 10,000.',
  discountCode: 'FREE DELIVERY > RS. 10,000',
  ctaLabel: 'Explore Offers & Deals',
  targetPage: 'home',
  accentTheme: 'royal',
  showFrequency: 'once_per_session',
};

const TARGET_PAGE_OPTIONS: { value: Exclude<StorePage, 'admin'>; label: string }[] = [
  { value: 'home', label: 'Home · Offers & Deals Shelf' },
  { value: 'olevel', label: 'O Level Books Page' },
  { value: 'alevel', label: 'A Level Books Page' },
  { value: 'children', label: 'Children Books Page' },
  { value: 'university', label: 'University Books Page' },
  { value: 'medical', label: 'Medical & Nursing Books Page' },
  { value: 'novels', label: 'Novels & Fiction Page' },
  { value: 'stationery', label: 'Office Stationery Page' },
];

const THEME_OPTIONS: { value: PromoTheme; label: string; swatchClass: string }[] = [
  { value: 'royal', label: 'Royal Blue', swatchClass: 'bg-[#1545B5]' },
  { value: 'emerald', label: 'Emerald Green', swatchClass: 'bg-emerald-700' },
  { value: 'gold', label: 'Royal Gold', swatchClass: 'bg-amber-600' },
  { value: 'crimson', label: 'Crimson Deal', swatchClass: 'bg-rose-700' },
];

async function compressPromoImage(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = rawUrl;
  });

  const maxWidth = 960;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return canvas.toDataURL('image/jpeg', 0.86);
}

export function AdminPromoManager({ adminToken, onUnauthorized }: AdminPromoManagerProps) {
  const { promoPopup, applyPromoPopup } = useCatalog();
  const [draft, setDraft] = useState<PromoPopupConfig>(() => promoPopup ?? DEFAULT_DRAFT);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadPromo = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/promo-popup', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as { promoPopup?: PromoPopupConfig };
        if (active && res.ok && data.promoPopup) {
          setDraft(data.promoPopup);
          applyPromoPopup(data.promoPopup);
        }
      } catch {
        // Fallback to context state if network issue occurs
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadPromo();
    return () => {
      active = false;
    };
  }, [adminToken, applyPromoPopup, onUnauthorized]);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const dataUrl = await compressPromoImage(file);
      const res = await fetch('/api/admin/catalog/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ itemId: 'promo-popup', dataUrl }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Could not upload offer photo.');
      }
      setDraft((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      setStatusMsg('Offer banner photo uploaded — click Save & Publish Popup to make it live.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (draft.title.trim().length < 2) {
      setErrorMsg('Popup headline must be at least 2 characters.');
      return;
    }
    if (draft.ctaLabel.trim().length < 2) {
      setErrorMsg('Button label must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/promo-popup', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          enabled: draft.enabled,
          badgeText: draft.badgeText.trim(),
          title: draft.title.trim(),
          subtitle: draft.subtitle.trim(),
          discountCode: draft.discountCode?.trim() || '',
          ctaLabel: draft.ctaLabel.trim(),
          targetPage: draft.targetPage,
          accentTheme: draft.accentTheme,
          imageUrl: draft.imageUrl?.trim() || '',
          showFrequency: draft.showFrequency,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { promoPopup?: PromoPopupConfig; error?: string };
      if (!res.ok || !data.promoPopup) {
        throw new Error(data.error || 'Unable to save popup settings.');
      }
      setDraft(data.promoPopup);
      applyPromoPopup(data.promoPopup);
      setStatusMsg(
        data.promoPopup.enabled
          ? 'Saved & published! Visitors opening the site will see this offer popup.'
          : 'Saved! Offers popup is currently turned OFF for visitors.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_DRAFT);
    setErrorMsg(null);
    setStatusMsg('Loaded default seasonal offer — click Save & Publish Popup to apply.');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">Offers &amp; Deals Opening Popup</h2>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  draft.enabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    draft.enabled ? 'bg-emerald-600' : 'bg-slate-500'
                  }`}
                />
                {draft.enabled ? 'Active on Site Open' : 'Paused / Hidden'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Control the welcome deal popup customers see when they open Naimal Book Shop. Turn it
              ON or OFF anytime, edit discounts, attach a flyer image, and preview before publishing.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#1890ff]" />
            <span>Preview as Customer</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-500/25 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save & Publish Popup'}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-2xl px-4 py-3 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-2xl px-4 py-3"
        >
          {errorMsg}
        </div>
      )}

      {/* Editor + Live Preview Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Form Controls */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="xl:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-5"
        >
          {/* Master Toggle Switch */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Show Offers Popup on Website Open
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                When enabled, visitors automatically see this deal window when opening the store.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              aria-label="Toggle offers popup on website open"
              onClick={() => setDraft((p) => ({ ...p, enabled: !p.enabled }))}
              className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                draft.enabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  draft.enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="promo-badge-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Top Badge Text
              </label>
              <input
                id="promo-badge-input"
                type="text"
                maxLength={80}
                value={draft.badgeText}
                onChange={(e) => setDraft((p) => ({ ...p, badgeText: e.target.value }))}
                placeholder="e.g. SEASON SPECIAL OFFER · 2026"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="promo-code-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Promo Code / Highlight Chip (Optional)
              </label>
              <input
                id="promo-code-input"
                type="text"
                maxLength={40}
                value={draft.discountCode ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, discountCode: e.target.value }))}
                placeholder="e.g. NAIMAL20 or FREE DELIVERY > RS. 10,000"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="promo-title-input"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Offer Headline *
            </label>
            <input
              id="promo-title-input"
              type="text"
              required
              maxLength={160}
              value={draft.title}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Flat 20% Off O & A Level Textbook Sets!"
              className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="promo-subtitle-input"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Deal Details &amp; Description
            </label>
            <textarea
              id="promo-subtitle-input"
              rows={3}
              maxLength={600}
              value={draft.subtitle}
              onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
              placeholder="Explain the discount, bundle eligibility, or delivery terms..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="promo-cta-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Action Button Label *
              </label>
              <input
                id="promo-cta-input"
                type="text"
                required
                maxLength={50}
                value={draft.ctaLabel}
                onChange={(e) => setDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                placeholder="e.g. Explore Offers & Deals"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="promo-target-select"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Where Action Button Goes
              </label>
              <select
                id="promo-target-select"
                value={draft.targetPage}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    targetPage: e.target.value as Exclude<StorePage, 'admin'>,
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white cursor-pointer"
              >
                {TARGET_PAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-slate-700 mb-2">Popup Color Theme</p>
              <div className="grid grid-cols-2 gap-2">
                {THEME_OPTIONS.map((t) => {
                  const active = draft.accentTheme === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, accentTheme: t.value }))}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'border-[#1890ff] bg-blue-50 text-slate-900 ring-2 ring-blue-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${t.swatchClass}`} />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="promo-frequency-select"
                className="block text-xs font-bold text-slate-700 mb-2"
              >
                Display Frequency
              </label>
              <select
                id="promo-frequency-select"
                value={draft.showFrequency}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    showFrequency:
                      e.target.value === 'every_visit' ? 'every_visit' : 'once_per_session',
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white cursor-pointer"
              >
                <option value="once_per_session">Once per browser session (Recommended)</option>
                <option value="every_visit">Every time page opens / refreshes</option>
              </select>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Updating and saving the offer automatically shows the new deal to visitors.
              </p>
            </div>
          </div>

          {/* Optional Offer Banner Image */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Offer Banner / Flyer Photo (Optional)
                </p>
                <p className="text-[11px] text-slate-500">
                  Upload a deal banner photo or paste an https:// image link.
                </p>
              </div>
              {draft.imageUrl && (
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, imageUrl: '' }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1890ff] text-xs font-bold cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{uploading ? 'Uploading...' : 'Upload Flyer Image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handlePhotoUpload(file);
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              <input
                type="text"
                value={draft.imageUrl ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="Or paste https:// image URL"
                aria-label="Offer banner image URL"
                className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default Offer</span>
            </button>

            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1890ff] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Save & Publish Popup'}</span>
            </button>
          </div>
        </form>

        {/* Right Column: Live Visual Preview */}
        <div className="xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Sparkles className="w-4 h-4 text-[#1890ff]" />
              <span>Live Visitor Popup Preview</span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {draft.enabled ? 'Will show on open' : 'Currently disabled'}
            </span>
          </div>

          <div
            className={`transition-opacity ${
              draft.enabled ? 'opacity-100' : 'opacity-55 grayscale-[30%]'
            }`}
          >
            <PromoPopupCard
              config={draft}
              isPreview
              onClose={() => {}}
              onExploreDeal={() => {}}
              onOpenBulkQuote={() => {}}
            />
          </div>
        </div>
      </div>

      {/* Full Modal Interactive Test Preview */}
      <OffersPopupModal
        open={previewOpen}
        config={draft}
        onClose={() => setPreviewOpen(false)}
        onExploreDeal={() => setPreviewOpen(false)}
        onOpenBulkQuote={() => setPreviewOpen(false)}
      />
    </div>
  );
}
