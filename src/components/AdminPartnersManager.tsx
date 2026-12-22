import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { PARTNER_CREST_STYLES, PARTNER_PALETTE_PRESETS } from '../data/partners';
import type { ClientPartner, PartnerCrestStyle } from '../types/books';
import { PartnerLogoEmblem } from './InstitutionalClientsSection';

interface AdminPartnersManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

interface PartnerDraft {
  id: string | null; // null when creating a new partner
  name: string;
  shortCode: string;
  location: string;
  scope: string;
  crestStyle: PartnerCrestStyle;
  palette: ClientPartner['palette'];
  logoImage: string;
  isBulkCta: boolean;
}

const EMPTY_DRAFT: PartnerDraft = {
  id: null,
  name: '',
  shortCode: '',
  location: 'Karachi, Pakistan',
  scope: 'Academic & Institutional Book Supply',
  crestStyle: 'shield',
  palette: { ...PARTNER_PALETTE_PRESETS[0].palette },
  logoImage: '',
  isBulkCta: false,
};

/** Resizes uploaded partner logos nicely while keeping PNG/WebP transparency intact. */
async function preparePartnerLogo(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Selected file is not a valid image.'));
    el.src = rawUrl;
  });

  const maxSide = 320;
  const scale = Math.max(img.width, img.height) > maxSide ? maxSide / Math.max(img.width, img.height) : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const isTransparentFriendly = file.type === 'image/png' || file.type === 'image/webp';
  return isTransparentFriendly
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.88);
}

export function AdminPartnersManager({ adminToken, onUnauthorized }: AdminPartnersManagerProps) {
  const { partners, applyPartners } = useCatalog();
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<PartnerDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPartners = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/partners', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = (await res.json()) as { partners?: ClientPartner[] };
        if (active && res.ok && Array.isArray(data.partners)) {
          applyPartners(data.partners);
        }
      } catch {
        // Fallback to context state
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadPartners();
    return () => {
      active = false;
    };
  }, [adminToken, applyPartners, onUnauthorized]);

  const uploadLogoFile = async (file: File): Promise<string | null> => {
    const dataUrl = await preparePartnerLogo(file);
    const res = await fetch('/api/admin/catalog/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ itemId: 'partner-logo', dataUrl }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return null;
    }
    const data = (await res.json()) as { imageUrl?: string; error?: string };
    if (!res.ok || !data.imageUrl) {
      throw new Error(data.error || 'Could not upload partner logo.');
    }
    return data.imageUrl;
  };

  /** One-click logo upload directly from any partner card. */
  const handleQuickLogoUpload = async (partner: ClientPartner, file: File | undefined) => {
    if (!file) return;
    setUploadingId(partner.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const imageUrl = await uploadLogoFile(file);
      if (!imageUrl) return;
      const saveRes = await fetch(`/api/admin/partners/${encodeURIComponent(partner.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ logoImage: imageUrl }),
      });
      if (saveRes.status === 401) {
        onUnauthorized();
        return;
      }
      const saveData = (await saveRes.json()) as { partners?: ClientPartner[]; error?: string };
      if (!saveRes.ok || !Array.isArray(saveData.partners)) {
        throw new Error(saveData.error || 'Failed to save partner logo.');
      }
      applyPartners(saveData.partners);
      setStatusMsg(`Updated logo for "${partner.name}" — live on your storefront now.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update logo.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleDraftLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingId('draft');
    setErrorMsg(null);
    try {
      const imageUrl = await uploadLogoFile(file);
      if (!imageUrl) return;
      setDraft((prev) => ({ ...prev, logoImage: imageUrl }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      setUploadingId(null);
    }
  };

  const openAddModal = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setDraft({
      ...EMPTY_DRAFT,
      palette: { ...PARTNER_PALETTE_PRESETS[0].palette },
    });
    setEditorOpen(true);
  };

  const openEditModal = (partner: ClientPartner) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setDraft({
      id: partner.id,
      name: partner.name,
      shortCode: partner.shortCode,
      location: partner.location,
      scope: partner.scope,
      crestStyle: partner.crestStyle,
      palette: { ...partner.palette },
      logoImage: partner.logoImage ?? '',
      isBulkCta: Boolean(partner.isBulkCta || partner.id === 'and-more'),
    });
    setEditorOpen(true);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (draft.name.trim().length < 2) {
      setErrorMsg('Please enter the partner school or institution name.');
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(draft.id);
      const url = isEdit
        ? `/api/admin/partners/${encodeURIComponent(draft.id!)}`
        : '/api/admin/partners';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: draft.name.trim(),
          shortCode: draft.shortCode.trim(),
          location: draft.location.trim(),
          scope: draft.scope.trim(),
          crestStyle: draft.crestStyle,
          palette: draft.palette,
          logoImage: draft.logoImage.trim(),
          isBulkCta: draft.isBulkCta,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { partners?: ClientPartner[]; error?: string };
      if (!res.ok || !Array.isArray(data.partners)) {
        throw new Error(data.error || 'Unable to save partner.');
      }
      applyPartners(data.partners);
      setEditorOpen(false);
      setStatusMsg(
        isEdit
          ? `Saved changes for "${draft.name.trim()}" — updated live on the home page.`
          : `Added new partner "${draft.name.trim()}" — now visible on the home page.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePartner = async (partner: ClientPartner) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/partners/${encodeURIComponent(partner.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { partners?: ClientPartner[]; error?: string };
      if (!res.ok || !Array.isArray(data.partners)) {
        throw new Error(data.error || 'Unable to remove partner.');
      }
      applyPartners(data.partners);
      setConfirmDeleteId(null);
      setStatusMsg(`Removed "${partner.name}" from your storefront partners list.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove partner.');
    }
  };

  const handleResetDefaults = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/partners/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { partners?: ClientPartner[]; error?: string };
      if (!res.ok || !Array.isArray(data.partners)) {
        throw new Error(data.error || 'Unable to restore default partners.');
      }
      applyPartners(data.partners);
      setConfirmReset(false);
      setStatusMsg('Restored the 8 default partner institutions.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to restore defaults.');
    }
  };

  const previewPartner: ClientPartner = {
    id: draft.id ?? 'preview',
    name: draft.name || 'Partner Institution Name',
    shortCode: (draft.shortCode || 'LOGO').toUpperCase().slice(0, 6),
    location: draft.location || 'Karachi, Pakistan',
    scope: draft.scope || 'Academic & Institutional Book Supply',
    crestStyle: draft.crestStyle,
    palette: draft.palette,
    logoImage: draft.logoImage.trim() || undefined,
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Partners &amp; Client School Logos
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1890ff] text-[11px] font-bold">
                {partners.length} Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Upload real school or company logos, edit names &amp; details, add new partner
              institutions, or remove old ones. Changes appear live on the home page immediately.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {confirmReset ? (
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs">
              <span className="font-semibold text-amber-900">Restore 8 defaults?</span>
              <button
                type="button"
                onClick={() => void handleResetDefaults()}
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded-lg bg-white text-slate-600 font-semibold border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restore Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-500/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Partner</span>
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

      {/* Partner Cards Grid */}
      {loading && partners.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-slate-500 border border-slate-100">
          Loading partners...
        </div>
      ) : partners.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center space-y-3 border border-slate-100">
          <Building2 className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No partners added yet</p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1890ff] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First Partner</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {partners.map((partner) => {
            const isUploading = uploadingId === partner.id;
            const isConfirmingDelete = confirmDeleteId === partner.id;

            return (
              <div
                key={partner.id}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <PartnerLogoEmblem client={partner} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {partner.name}
                      </h3>
                    </div>
                    <p className="text-[11px] font-semibold text-[#1890ff] mt-0.5 truncate">
                      {partner.location}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {partner.scope}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                      {partner.logoImage ? 'Custom logo image active' : `Badge crest (${partner.shortCode})`}
                    </p>
                  </div>
                </div>

                {/* Quick Action Row */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1890ff] text-[11px] font-bold cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{isUploading ? 'Uploading...' : 'Change Logo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={isUploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          void handleQuickLogoUpload(partner, file);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => openEditModal(partner)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDeletePartner(partner)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(partner.id)}
                      aria-label={`Remove ${partner.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Partner Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit Partner Institution' : 'Add New Partner Institution'}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1890ff] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {draft.id ? 'Edit Partner Details & Logo' : 'Add New Partner Institution'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Upload a school/company logo or customize the built-in crest badge.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close partner editor"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Card Preview */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-4">
              <PartnerLogoEmblem client={previewPartner} />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                  Live Storefront Preview
                </p>
                <h4 className="text-sm font-bold text-slate-900 truncate">
                  {previewPartner.name}
                </h4>
                <p className="text-[11px] font-semibold text-[#1890ff] truncate">
                  {previewPartner.location}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{previewPartner.scope}</p>
              </div>
            </div>

            <form onSubmit={(e) => void handleSaveDraft(e)} className="space-y-4">
              {/* Logo Upload & Link */}
              <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">Partner Logo Image</p>
                  {draft.logoImage && (
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, logoImage: '' }))}
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1890ff] text-xs font-bold cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploadingId === 'draft' ? 'Uploading...' : 'Upload Logo Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadingId === 'draft'}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        void handleDraftLogoUpload(file);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={draft.logoImage}
                    onChange={(e) => setDraft((p) => ({ ...p, logoImage: e.target.value }))}
                    placeholder="Or paste https:// logo link"
                    aria-label="Partner logo image URL"
                    className="flex-1 min-w-[180px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="partner-name-input"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    School / Partner Name *
                  </label>
                  <input
                    id="partner-name-input"
                    type="text"
                    required
                    maxLength={120}
                    value={draft.name}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Beaconhouse School"
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="partner-code-input"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Badge Code
                  </label>
                  <input
                    id="partner-code-input"
                    type="text"
                    maxLength={12}
                    value={draft.shortCode}
                    onChange={(e) => setDraft((p) => ({ ...p, shortCode: e.target.value }))}
                    placeholder="e.g. BSS"
                    className="w-full px-3 py-2.5 text-sm uppercase font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="partner-location-input"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    City / Location
                  </label>
                  <input
                    id="partner-location-input"
                    type="text"
                    maxLength={100}
                    value={draft.location}
                    onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Karachi, Pakistan"
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="partner-crest-select"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    Fallback Badge Style
                  </label>
                  <select
                    id="partner-crest-select"
                    value={draft.crestStyle}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        crestStyle: e.target.value as PartnerCrestStyle,
                      }))
                    }
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white cursor-pointer"
                  >
                    {PARTNER_CREST_STYLES.map((style) => (
                      <option key={style.value} value={style.value}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="partner-scope-input"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Supply Details / Tagline
                </label>
                <input
                  id="partner-scope-input"
                  type="text"
                  maxLength={140}
                  value={draft.scope}
                  onChange={(e) => setDraft((p) => ({ ...p, scope: e.target.value }))}
                  placeholder="e.g. O & A Level Syllabus Bundles"
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white"
                />
              </div>

              {/* Fallback Badge Color Presets */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Badge Color Preset (when no logo image is uploaded)
                </p>
                <div className="flex flex-wrap gap-2">
                  {PARTNER_PALETTE_PRESETS.map((preset) => {
                    const selected = draft.palette.bg.toLowerCase() === preset.palette.bg.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, palette: { ...preset.palette } }))}
                        className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                          selected
                            ? 'border-[#1890ff] bg-blue-50 text-slate-900 ring-2 ring-blue-200'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border shrink-0"
                          style={{
                            backgroundColor: preset.palette.bg,
                            borderColor: preset.palette.ring,
                          }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingId === 'draft'}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1890ff] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : draft.id ? 'Save Changes' : 'Add Partner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
