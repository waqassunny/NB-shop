import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type {
  NewsletterSubscriber,
  SocialLinkItem,
  SocialLinksConfig,
  TestimonialItem,
  TestimonialsConfig,
} from '../types/books';
import { SocialLinksRow } from './SocialLinksRow';

interface AdminSocialAndReviewsManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

type ManagerTab = 'social' | 'reviews' | 'newsletter';

export function AdminSocialAndReviewsManager({
  adminToken,
  onUnauthorized,
}: AdminSocialAndReviewsManagerProps) {
  const { socialLinks, testimonials, applySocialLinks, applyTestimonials } = useCatalog();
  const [tab, setTab] = useState<ManagerTab>('social');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Social Links state
  const [socialDraft, setSocialDraft] = useState<SocialLinkItem[]>(() =>
    socialLinks.items.map((item) => ({ ...item }))
  );
  const [savingSocial, setSavingSocial] = useState(false);

  // Testimonials state
  const [reviewsEnabled, setReviewsEnabled] = useState(testimonials.enabled);
  const [reviewsHeadline, setReviewsHeadline] = useState(testimonials.headline);
  const [reviewsSubtitle, setReviewsSubtitle] = useState(testimonials.subtitle);
  const [reviewsList, setReviewsList] = useState<TestimonialItem[]>(() =>
    testimonials.items.map((r) => ({ ...r }))
  );
  const [savingReviews, setSavingReviews] = useState(false);
  const [resettingReviews, setResettingReviews] = useState(false);

  // Newsletter state
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  useEffect(() => {
    setSocialDraft(socialLinks.items.map((item) => ({ ...item })));
  }, [socialLinks]);

  useEffect(() => {
    setReviewsEnabled(testimonials.enabled);
    setReviewsHeadline(testimonials.headline);
    setReviewsSubtitle(testimonials.subtitle);
    setReviewsList(testimonials.items.map((r) => ({ ...r })));
  }, [testimonials]);

  const fetchSubscribers = useCallback(async () => {
    setLoadingSubs(true);
    try {
      const res = await fetch('/api/admin/newsletter', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { subscribers?: NewsletterSubscriber[] };
      if (res.ok && Array.isArray(data.subscribers)) {
        setSubscribers(data.subscribers);
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Unable to load newsletter subscribers.' });
    } finally {
      setLoadingSubs(false);
    }
  }, [adminToken, onUnauthorized]);

  useEffect(() => {
    if (tab === 'newsletter') {
      void fetchSubscribers();
    }
  }, [tab, fetchSubscribers]);

  const handleSaveSocial = async () => {
    setSavingSocial(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/social-links', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ items: socialDraft }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { socialLinks?: SocialLinksConfig; error?: string };
      if (!res.ok || !data.socialLinks) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save social links.' });
        return;
      }
      applySocialLinks(data.socialLinks);
      setStatusMsg({
        type: 'ok',
        text: 'Social media links saved! Enabled links now show in your Footer and Contact section.',
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while saving social media links.' });
    } finally {
      setSavingSocial(false);
    }
  };

  const handleSaveReviews = async () => {
    setSavingReviews(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/testimonials', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          enabled: reviewsEnabled,
          headline: reviewsHeadline,
          subtitle: reviewsSubtitle,
          items: reviewsList,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { testimonials?: TestimonialsConfig; error?: string };
      if (!res.ok || !data.testimonials) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save reviews.' });
        return;
      }
      applyTestimonials(data.testimonials);
      setStatusMsg({ type: 'ok', text: 'Customer reviews updated live on your storefront!' });
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while saving reviews.' });
    } finally {
      setSavingReviews(false);
    }
  };

  const handleResetReviews = async () => {
    setResettingReviews(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/testimonials/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { testimonials?: TestimonialsConfig };
      if (res.ok && data.testimonials) {
        applyTestimonials(data.testimonials);
        setStatusMsg({ type: 'ok', text: 'Customer reviews restored to defaults.' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while resetting reviews.' });
    } finally {
      setResettingReviews(false);
    }
  };

  const handleAddReview = () => {
    setReviewsList((prev) => [
      {
        id: `rev_${Date.now()}`,
        name: '',
        role: 'Customer',
        location: 'Karachi, Pakistan',
        rating: 5,
        quote: '',
        verifiedTag: 'Verified Order',
      },
      ...prev,
    ]);
  };

  const handleDeleteSubscriber = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/newsletter/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { subscribers?: NewsletterSubscriber[] };
      if (res.ok && Array.isArray(data.subscribers)) {
        setSubscribers(data.subscribers);
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to remove subscriber.' });
    }
  };

  const handleExportCsv = () => {
    if (subscribers.length === 0) return;
    const rows = [
      ['Email', 'Subscribed Date'],
      ...subscribers.map((s) => [s.email, s.subscribedAtIso]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naimal-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-royal-700">
            Growth &amp; Community
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Social Media, Reviews &amp; Newsletter
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage your Facebook, Instagram, TikTok, YouTube &amp; WhatsApp links, customer
            testimonials, and saved newsletter emails.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'social', label: 'Social Media Links', icon: Share2 },
              { id: 'reviews', label: 'Customer Reviews', icon: Star },
              { id: 'newsletter', label: 'Newsletter Emails', icon: Mail },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setStatusMsg(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-royal-700 text-white border-royal-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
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
            <button type="button" onClick={() => setStatusMsg(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Social Media Links */}
      {tab === 'social' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-navy-900">
            Paste your full profile link (for example{' '}
            <span className="font-mono font-semibold">https://www.facebook.com/yourpage</span>) in
            the <strong>Page Link (URL)</strong> box — the <strong>Show</strong> box will turn on
            automatically. Then click <strong>Save Social Links</strong>.
          </div>

          <div className="space-y-3">
            {socialDraft.map((item) => {
              const hasUrl = Boolean(item.url.trim());
              const isLive = hasUrl && item.enabled;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end ${
                    isLive ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200'
                  }`}
                >
                  <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-3 pb-1">
                    <div>
                      <span className="text-sm font-bold text-slate-900 block">{item.label}</span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isLive
                            ? 'text-emerald-700'
                            : hasUrl
                              ? 'text-slate-500'
                              : 'text-amber-700'
                        }`}
                      >
                        {isLive ? 'Showing on site' : hasUrl ? 'Hidden' : 'Paste URL to show'}
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) =>
                          setSocialDraft((prev) =>
                            prev.map((row) =>
                              row.id === item.id ? { ...row, enabled: e.target.checked } : row
                            )
                          )
                        }
                        className="rounded border-slate-300 text-royal-700"
                      />
                      <span>Show</span>
                    </label>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Display Name / Handle
                    </label>
                    <input
                      type="text"
                      value={item.handle}
                      onChange={(e) =>
                        setSocialDraft((prev) =>
                          prev.map((row) =>
                            row.id === item.id ? { ...row, handle: e.target.value } : row
                          )
                        )
                      }
                      placeholder="@naimalbookshop"
                      maxLength={80}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-royal-600"
                    />
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Page Link (URL)
                    </label>
                    <input
                      type="text"
                      value={item.url}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        const wasEmpty = !item.url.trim();
                        setSocialDraft((prev) =>
                          prev.map((row) =>
                            row.id === item.id
                              ? {
                                  ...row,
                                  url: nextVal,
                                  enabled: nextVal.trim()
                                    ? wasEmpty
                                      ? true
                                      : row.enabled
                                    : false,
                                }
                              : row
                          )
                        );
                      }}
                      placeholder={`https://www.${item.platform}.com/yourpage`}
                      maxLength={500}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-royal-600"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-ink-950 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-gold-400">
              Footer Preview (enabled links with valid URLs):
            </span>
            <SocialLinksRow items={socialDraft} variant="dark" showLabels />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleSaveSocial()}
              disabled={savingSocial}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-royal-700 hover:bg-navy-900 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSocial ? 'Saving...' : 'Save Social Links'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Customer Reviews */}
      {tab === 'reviews' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={reviewsEnabled}
                onChange={(e) => setReviewsEnabled(e.target.checked)}
                className="rounded border-slate-300 text-royal-700"
              />
              <span>Show Customer Reviews section on Home Page</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAddReview}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Review</span>
              </button>
              <button
                type="button"
                onClick={() => void handleResetReviews()}
                disabled={resettingReviews}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{resettingReviews ? 'Resetting...' : 'Reset Default'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Section Headline
              </label>
              <input
                type="text"
                value={reviewsHeadline}
                onChange={(e) => setReviewsHeadline(e.target.value)}
                maxLength={120}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Subtitle
              </label>
              <input
                type="text"
                value={reviewsSubtitle}
                onChange={(e) => setReviewsSubtitle(e.target.value)}
                maxLength={240}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-royal-600"
              />
            </div>
          </div>

          <div className="space-y-3">
            {reviewsList.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    value={rev.name}
                    onChange={(e) =>
                      setReviewsList((prev) =>
                        prev.map((r) => (r.id === rev.id ? { ...r, name: e.target.value } : r))
                      )
                    }
                    placeholder="Customer Name"
                    maxLength={80}
                    className="px-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    value={rev.role}
                    onChange={(e) =>
                      setReviewsList((prev) =>
                        prev.map((r) => (r.id === rev.id ? { ...r, role: e.target.value } : r))
                      )
                    }
                    placeholder="Role (e.g. O Level Parent)"
                    maxLength={80}
                    className="px-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    value={rev.location}
                    onChange={(e) =>
                      setReviewsList((prev) =>
                        prev.map((r) => (r.id === rev.id ? { ...r, location: e.target.value } : r))
                      )
                    }
                    placeholder="City / Country"
                    maxLength={80}
                    className="px-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={rev.rating}
                      onChange={(e) =>
                        setReviewsList((prev) =>
                          prev.map((r) =>
                            r.id === rev.id ? { ...r, rating: Number(e.target.value) } : r
                          )
                        )
                      }
                      aria-label="Star rating"
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white rounded-lg border border-slate-200"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setReviewsList((prev) => prev.filter((r) => r.id !== rev.id))}
                      aria-label="Delete review"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <textarea
                    rows={2}
                    value={rev.quote}
                    onChange={(e) =>
                      setReviewsList((prev) =>
                        prev.map((r) => (r.id === rev.id ? { ...r, quote: e.target.value } : r))
                      )
                    }
                    placeholder="Customer review quote..."
                    maxLength={420}
                    className="md:col-span-3 px-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    value={rev.verifiedTag ?? ''}
                    onChange={(e) =>
                      setReviewsList((prev) =>
                        prev.map((r) =>
                          r.id === rev.id ? { ...r, verifiedTag: e.target.value } : r
                        )
                      )
                    }
                    placeholder="Badge (e.g. Verified Order)"
                    maxLength={40}
                    className="px-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200 self-start"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleSaveReviews()}
              disabled={savingReviews}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-royal-700 hover:bg-navy-900 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingReviews ? 'Saving...' : 'Save Customer Reviews'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: Newsletter Subscribers */}
      {tab === 'newsletter' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Saved Subscribers ({subscribers.length})
              </h3>
              <p className="text-xs text-slate-500">
                Emails submitted from the newsletter bar at the bottom of your storefront.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void fetchSubscribers()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSubs ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={subscribers.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {subscribers.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              {loadingSubs
                ? 'Loading newsletter emails...'
                : 'No subscribers yet — new emails entered in the footer newsletter bar will appear here automatically.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {subscribers.map((sub) => (
                <div
                  key={sub.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{sub.email}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(sub.subscribedAtIso).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSubscriber(sub.id)}
                    aria-label={`Remove ${sub.email}`}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
