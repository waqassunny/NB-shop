import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { type CatalogSnapshotPayload, useCatalog } from '../contexts/CatalogContext';
import { ALL_CATEGORIES, CATALOG_BOOKS } from '../data/catalog';
import { STATIONERY_GROUPS, STATIONERY_ITEMS } from '../data/stationery';
import type {
  AvailabilityStatus,
  BookCategory,
  BookItem,
  StationeryGroup,
  StudyLevel,
} from '../types/books';
import { AdminBulkImportModal } from './AdminBulkImportModal';
import { BookCover } from './BookCover';
import { StationeryVisual } from './StationeryVisual';

interface AdminCatalogManagerProps {
  adminToken: string;
  onUnauthorized: () => void;
}

type CatalogTab =
  | 'all'
  | 'cambridge'
  | 'children'
  | 'university'
  | 'medical'
  | 'novels'
  | 'stationery'
  | 'edited'
  | 'removed';

interface DraftState {
  title: string;
  author: string;
  publisher: string;
  edition: string;
  isbn: string;
  synopsis: string;
  availability: AvailabilityStatus;
  pricePkr: string;
  originalPricePkr: string;
  coverImage: string;
  showMoreText?: boolean;
  confirmDelete?: boolean;
  uploading?: boolean;
  saving?: boolean;
  statusMsg?: string;
  errorMsg?: string;
}

interface NewItemFormState {
  itemType: 'book' | 'stationery';
  title: string;
  author: string;
  category: BookCategory;
  studyLevel: StudyLevel;
  stationeryGroup: StationeryGroup;
  publisher: string;
  edition: string;
  isbn: string;
  availability: AvailabilityStatus;
  pricePkr: string;
  originalPricePkr: string;
  coverImage: string;
  synopsis: string;
  uploading: boolean;
  saving: boolean;
  errorMsg?: string;
}

const BOOK_LEVEL_OPTIONS: { value: StudyLevel; label: string; defaultCategory: BookCategory }[] = [
  { value: 'medical', label: 'Medical & Nursing', defaultCategory: 'Medical & Nursing Books' },
  { value: 'novels', label: 'Novels & Fiction', defaultCategory: 'Novels & Literary Fiction' },
  { value: 'olevel', label: 'O Level Books', defaultCategory: 'O Level and A Level Books' },
  { value: 'alevel', label: 'A Level Books', defaultCategory: 'O Level and A Level Books' },
  { value: 'children', label: 'Children Books', defaultCategory: 'School and College Textbooks' },
  { value: 'university', label: 'University Books', defaultCategory: 'University and Academic Books' },
];

function createEmptyNewForm(): NewItemFormState {
  return {
    itemType: 'book',
    title: '',
    author: '',
    category: ALL_CATEGORIES[0],
    studyLevel: 'medical',
    stationeryGroup: 'Writing & Desk',
    publisher: '',
    edition: '2026 Edition',
    isbn: '',
    availability: 'In Stock',
    pricePkr: '',
    originalPricePkr: '',
    coverImage: '',
    synopsis: '',
    uploading: false,
    saving: false,
  };
}

/** Downscales large phone/camera images on a canvas so uploads stay fast & crisp. */
async function compressImageToDataUrl(file: File): Promise<string> {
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

  const maxWidth = 720;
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

function buildInitialDraft(item: BookItem): DraftState {
  return {
    title: item.title,
    author: item.author,
    publisher: item.publisher,
    edition: item.edition,
    isbn: item.isbn,
    synopsis: item.synopsis,
    availability: item.availability,
    pricePkr: String(item.pricePkr),
    originalPricePkr: item.originalPricePkr ? String(item.originalPricePkr) : '',
    coverImage: item.coverImage ?? '',
  };
}

export function AdminCatalogManager({
  adminToken,
  onUnauthorized,
}: AdminCatalogManagerProps) {
  const {
    allItems,
    removedItems,
    customItemIds,
    overrides,
    applyServerSnapshot,
  } = useCatalog();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<CatalogTab>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [newForm, setNewForm] = useState<NewItemFormState>(createEmptyNewForm);
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);

  const baseLookup = useMemo(() => {
    const map = new Map<string, BookItem>();
    for (const item of [...CATALOG_BOOKS, ...STATIONERY_ITEMS]) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const filteredItems = useMemo(() => {
    const source = tab === 'removed' ? removedItems : allItems;
    const q = search.trim().toLowerCase();
    return source.filter((item) => {
      if (tab === 'cambridge' && item.studyLevel !== 'olevel' && item.studyLevel !== 'alevel') {
        return false;
      }
      if (tab === 'children' && item.studyLevel !== 'children') return false;
      if (tab === 'university' && item.studyLevel !== 'university') return false;
      if (tab === 'medical' && item.studyLevel !== 'medical') return false;
      if (tab === 'novels' && item.studyLevel !== 'novels') return false;
      if (tab === 'stationery' && item.studyLevel !== 'stationery') return false;
      if (tab === 'edited' && !overrides[item.id] && !customItemIds.has(item.id)) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.isbn.toLowerCase().includes(q)
      );
    });
  }, [allItems, removedItems, tab, search, overrides, customItemIds]);

  const getDraft = (item: BookItem): DraftState => drafts[item.id] ?? buildInitialDraft(item);

  const patchDraft = (id: string, item: BookItem, patch: Partial<DraftState>) => {
    setDrafts((prev) => {
      const current = prev[id] ?? buildInitialDraft(item);
      return {
        ...prev,
        [id]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const uploadPhotoFile = async (itemId: string, file: File): Promise<{ imageUrl?: string; error?: string }> => {
    const dataUrl = await compressImageToDataUrl(file);
    const res = await fetch('/api/admin/catalog/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ itemId, dataUrl }),
    });

    if (res.status === 401) {
      onUnauthorized();
      return { error: 'Admin session expired.' };
    }

    const data = (await res.json()) as { imageUrl?: string; error?: string };
    if (!res.ok || !data.imageUrl) {
      return { error: data.error || 'Could not upload photo.' };
    }
    return { imageUrl: data.imageUrl };
  };

  const handlePhotoSelect = async (item: BookItem, file: File | undefined) => {
    if (!file) return;
    patchDraft(item.id, item, { uploading: true, errorMsg: undefined, statusMsg: undefined });

    try {
      const result = await uploadPhotoFile(item.id, file);
      if (!result.imageUrl) {
        patchDraft(item.id, item, {
          uploading: false,
          errorMsg: result.error || 'Could not upload photo.',
        });
        return;
      }

      patchDraft(item.id, item, {
        uploading: false,
        coverImage: result.imageUrl,
        statusMsg: 'Photo ready — click Save Changes to publish!',
      });
    } catch {
      patchDraft(item.id, item, {
        uploading: false,
        errorMsg: 'Could not read or upload the selected image.',
      });
    }
  };

  const handleNewFormPhotoSelect = async (file: File | undefined) => {
    if (!file) return;
    setNewForm((prev) => ({ ...prev, uploading: true, errorMsg: undefined }));
    try {
      const result = await uploadPhotoFile('new-item', file);
      if (!result.imageUrl) {
        setNewForm((prev) => ({
          ...prev,
          uploading: false,
          errorMsg: result.error || 'Could not upload photo.',
        }));
        return;
      }
      setNewForm((prev) => ({
        ...prev,
        uploading: false,
        coverImage: result.imageUrl || '',
      }));
    } catch {
      setNewForm((prev) => ({
        ...prev,
        uploading: false,
        errorMsg: 'Could not read or upload image.',
      }));
    }
  };

  const handleCreateNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newForm.title.trim();
    const cleanAuthor = newForm.author.trim();
    const priceNum = Number(newForm.pricePkr);
    const origNum = newForm.originalPricePkr.trim() ? Number(newForm.originalPricePkr) : undefined;

    if (cleanTitle.length < 2) {
      setNewForm((prev) => ({ ...prev, errorMsg: 'Please enter a title (at least 2 characters).' }));
      return;
    }
    if (cleanAuthor.length < 1) {
      setNewForm((prev) => ({
        ...prev,
        errorMsg:
          newForm.itemType === 'stationery'
            ? 'Please enter the brand, pack size, or subtitle.'
            : 'Please enter the author or publisher subtitle.',
      }));
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 1) {
      setNewForm((prev) => ({ ...prev, errorMsg: 'Please enter a valid selling price in PKR.' }));
      return;
    }
    if (origNum !== undefined && (!Number.isFinite(origNum) || origNum < 1)) {
      setNewForm((prev) => ({ ...prev, errorMsg: 'Original MRP must be blank or a valid PKR amount.' }));
      return;
    }

    setNewForm((prev) => ({ ...prev, saving: true, errorMsg: undefined }));

    try {
      const payload = {
        title: cleanTitle,
        author: cleanAuthor,
        category:
          newForm.itemType === 'stationery'
            ? 'Office & Corporate Stationery'
            : newForm.category,
        studyLevel: newForm.itemType === 'stationery' ? 'stationery' : newForm.studyLevel,
        stationeryGroup:
          newForm.itemType === 'stationery' ? newForm.stationeryGroup : undefined,
        publisher: newForm.publisher.trim() || 'Naimal Verified Supply',
        edition: newForm.edition.trim() || '2026 Edition',
        isbn: newForm.isbn.trim() || undefined,
        availability: newForm.availability,
        pricePkr: Math.round(priceNum),
        originalPricePkr: origNum !== undefined ? Math.round(origNum) : undefined,
        coverImage: newForm.coverImage.trim() || undefined,
        synopsis: newForm.synopsis.trim() || undefined,
      };

      const res = await fetch('/api/admin/catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json()) as CatalogSnapshotPayload & {
        item?: BookItem;
        error?: string;
      };

      if (!res.ok) {
        setNewForm((prev) => ({
          ...prev,
          saving: false,
          errorMsg: data.error || 'Could not add item.',
        }));
        return;
      }

      applyServerSnapshot(data);
      setAddModalOpen(false);
      setNewForm(createEmptyNewForm());
      setTab(payload.studyLevel === 'stationery' ? 'stationery' : 'all');
      setBannerFeedback(`Added "${cleanTitle}" live to the storefront!`);
    } catch {
      setNewForm((prev) => ({
        ...prev,
        saving: false,
        errorMsg: 'Network error while adding item.',
      }));
    }
  };

  const handleSaveItem = async (item: BookItem) => {
    const d = getDraft(item);
    const cleanTitle = d.title.trim();
    const cleanAuthor = d.author.trim();
    const priceNum = Number(d.pricePkr);
    const origNum = d.originalPricePkr.trim() ? Number(d.originalPricePkr) : null;

    if (cleanTitle.length < 2) {
      patchDraft(item.id, item, { errorMsg: 'Please enter a valid title (at least 2 characters).' });
      return;
    }
    if (cleanAuthor.length < 1) {
      patchDraft(item.id, item, { errorMsg: 'Please enter an author or subtitle.' });
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      patchDraft(item.id, item, { errorMsg: 'Please enter a valid price in PKR.' });
      return;
    }
    if (origNum !== null && (!Number.isFinite(origNum) || origNum <= 0)) {
      patchDraft(item.id, item, { errorMsg: 'Original MRP must be blank or a valid PKR amount.' });
      return;
    }

    patchDraft(item.id, item, { saving: true, errorMsg: undefined, statusMsg: undefined });

    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(item.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          author: cleanAuthor,
          publisher: d.publisher.trim() || item.publisher,
          edition: d.edition.trim() || item.edition,
          isbn: d.isbn.trim() || item.isbn,
          synopsis: d.synopsis.trim() || item.synopsis,
          availability: d.availability,
          pricePkr: Math.round(priceNum),
          originalPricePkr: origNum !== null ? Math.round(origNum) : null,
          coverImage: d.coverImage.trim() ? d.coverImage.trim() : null,
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json()) as CatalogSnapshotPayload & { error?: string };

      if (!res.ok || !data.overrides) {
        patchDraft(item.id, item, {
          saving: false,
          errorMsg: data.error || 'Could not save changes.',
        });
        return;
      }

      applyServerSnapshot(data);
      patchDraft(item.id, item, {
        saving: false,
        statusMsg: 'Saved live on storefront!',
      });
    } catch {
      patchDraft(item.id, item, {
        saving: false,
        errorMsg: 'Network error while saving changes.',
      });
    }
  };

  const handleRemoveItem = async (item: BookItem) => {
    patchDraft(item.id, item, { saving: true, errorMsg: undefined, statusMsg: undefined });
    try {
      const res = await fetch(`/api/admin/catalog/item/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as CatalogSnapshotPayload & { error?: string };
      if (!res.ok) {
        patchDraft(item.id, item, {
          saving: false,
          confirmDelete: false,
          errorMsg: data.error || 'Could not remove item.',
        });
        return;
      }
      applyServerSnapshot(data);
      setBannerFeedback(`Removed "${item.title}" from the storefront.`);
    } catch {
      patchDraft(item.id, item, {
        saving: false,
        confirmDelete: false,
        errorMsg: 'Network error while removing item.',
      });
    }
  };

  const handleRestoreItem = async (item: BookItem) => {
    patchDraft(item.id, item, { saving: true, errorMsg: undefined });
    try {
      const res = await fetch(
        `/api/admin/catalog/item/${encodeURIComponent(item.id)}/restore`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        }
      );
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as CatalogSnapshotPayload & { error?: string };
      if (!res.ok) {
        patchDraft(item.id, item, { saving: false, errorMsg: data.error || 'Failed to restore item.' });
        return;
      }
      applyServerSnapshot(data);
      setBannerFeedback(`Restored "${item.title}" back to the storefront.`);
    } catch {
      patchDraft(item.id, item, { saving: false, errorMsg: 'Network error restoring item.' });
    }
  };

  const handleResetItem = async (item: BookItem) => {
    patchDraft(item.id, item, { saving: true, errorMsg: undefined, statusMsg: undefined });
    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as CatalogSnapshotPayload;
      if (res.ok && data.overrides) {
        applyServerSnapshot(data);
        const orig = baseLookup.get(item.id);
        setDrafts((prev) => {
          const next = { ...prev };
          if (orig) {
            next[item.id] = {
              ...buildInitialDraft(orig),
              statusMsg: 'Reset to default.',
            };
          } else {
            delete next[item.id];
          }
          return next;
        });
      }
    } catch {
      patchDraft(item.id, item, { saving: false, errorMsg: 'Failed to reset item.' });
    }
  };

  const editedCount = Object.keys(overrides).length + customItemIds.size;

  const newPreviewItem: BookItem = {
    id: 'preview-new',
    title: newForm.title.trim() || 'New Title Preview',
    author: newForm.author.trim() || 'Author or Brand',
    category: newForm.itemType === 'stationery' ? 'Office & Corporate Stationery' : newForm.category,
    studyLevel: newForm.itemType === 'stationery' ? 'stationery' : newForm.studyLevel,
    stationeryGroup: newForm.itemType === 'stationery' ? newForm.stationeryGroup : undefined,
    publisher: newForm.publisher.trim() || 'Naimal Supply',
    isbn: newForm.isbn.trim() || 'NEW-2026',
    edition: newForm.edition.trim() || '2026 Edition',
    pages: 300,
    binding: 'Paperback',
    pricePkr: Number(newForm.pricePkr) || 1500,
    rating: 4.9,
    reviewCount: 1,
    availability: newForm.availability,
    coverImage: newForm.coverImage.trim() || undefined,
    synopsis: newForm.synopsis,
    coverPalette:
      newForm.itemType === 'stationery'
        ? { bg: '#065F46', accent: '#34D399', text: '#FFFFFF', motif: 'grid' }
        : newForm.studyLevel === 'medical'
          ? { bg: '#0F4C5C', accent: '#2DD4BF', text: '#FFFFFF', motif: 'crest' }
          : { bg: '#0B1F44', accent: '#FACC15', text: '#FFFFFF', motif: 'folio' },
  };

  return (
    <div className="space-y-5">
      {/* Intro Banner + Add New Button */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1890ff] mb-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Easy Storefront Editor · Add, Edit, or Remove Items</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Manage Books, Novels, Medical &amp; Office Stationery
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click <strong>+ Add New Book / Stationery</strong> to list new products, edit any
              title/price/photo inline, or click <strong>Remove</strong> to take items off the
              storefront.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setBulkImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Bulk Excel / CSV Upload</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNewForm(createEmptyNewForm());
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add New Book / Stationery</span>
            </button>

            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find book title, ISBN, or stationery..."
                aria-label="Find book or stationery item"
                className="w-56 sm:w-64 pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
              />
            </div>
          </div>
        </div>

        {bannerFeedback && (
          <div
            role="status"
            className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-3"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{bannerFeedback}</span>
            </span>
            <button
              type="button"
              onClick={() => setBannerFeedback(null)}
              aria-label="Dismiss message"
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All Catalog (${allItems.length})` },
              { id: 'medical', label: 'Medical & Nursing' },
              { id: 'novels', label: 'Novels & Fiction' },
              { id: 'cambridge', label: 'Cambridge O & A Level' },
              { id: 'children', label: 'Children Books' },
              { id: 'university', label: 'University, Law & CS' },
              { id: 'stationery', label: 'Office Stationery' },
              { id: 'edited', label: `Custom / Edited (${editedCount})` },
              { id: 'removed', label: `Removed (${removedItems.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? t.id === 'removed'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-[#1890ff] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Removed Items View vs Active Editor Cards */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-500 text-sm">
          {tab === 'removed'
            ? 'No removed books or stationery items.'
            : 'No matching items found. Try another search or add a new item above.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const d = getDraft(item);
            const isCustom = customItemIds.has(item.id);
            const isEdited = Boolean(overrides[item.id]);
            const previewItem: BookItem = {
              ...item,
              title: d.title.trim() || item.title,
              author: d.author.trim() || item.author,
              publisher: d.publisher.trim() || item.publisher,
              edition: d.edition.trim() || item.edition,
              coverImage: d.coverImage.trim() || undefined,
            };

            if (tab === 'removed') {
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-rose-200 p-4 sm:p-5 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 shrink-0">
                      {item.studyLevel === 'stationery' && !item.coverImage ? (
                        <StationeryVisual item={item} />
                      ) : (
                        <BookCover book={item} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-rose-600">
                        Removed from Store · {item.category}
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.author} · Rs. {item.pricePkr.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRestoreItem(item)}
                    disabled={d.saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{d.saving ? 'Restoring...' : 'Restore to Store'}</span>
                  </button>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.08)] flex flex-col sm:flex-row gap-4 ${
                  isCustom
                    ? 'border-emerald-300 ring-1 ring-emerald-100'
                    : isEdited
                      ? 'border-blue-300 ring-1 ring-blue-100'
                      : 'border-slate-100'
                }`}
              >
                {/* Live Cover Preview */}
                <div className="w-28 sm:w-32 shrink-0 mx-auto sm:mx-0">
                  {item.studyLevel === 'stationery' && !previewItem.coverImage ? (
                    <StationeryVisual item={previewItem} />
                  ) : (
                    <BookCover book={previewItem} />
                  )}
                </div>

                {/* Editor Fields */}
                <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2.5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1890ff] truncate">
                        <Tag className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.category}</span>
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            Added by Admin
                          </span>
                        )}
                        {!isCustom && isEdited && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                            Edited
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Editable Title */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Book / Item Title
                      </label>
                      <input
                        type="text"
                        value={d.title}
                        maxLength={220}
                        onChange={(e) =>
                          patchDraft(item.id, item, {
                            title: e.target.value,
                            statusMsg: undefined,
                            errorMsg: undefined,
                          })
                        }
                        className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                      />
                    </div>

                    {/* Editable Author / Subtitle */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Author / Brand / Subtitle Text
                      </label>
                      <input
                        type="text"
                        value={d.author}
                        maxLength={180}
                        onChange={(e) =>
                          patchDraft(item.id, item, {
                            author: e.target.value,
                            statusMsg: undefined,
                            errorMsg: undefined,
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                      />
                    </div>

                    {/* Price Inputs */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Selling Price (Rs.)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500000}
                          value={d.pricePkr}
                          onChange={(e) =>
                            patchDraft(item.id, item, {
                              pricePkr: e.target.value,
                              statusMsg: undefined,
                              errorMsg: undefined,
                            })
                          }
                          className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Original MRP (Optional)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500000}
                          value={d.originalPricePkr}
                          placeholder="No discount"
                          onChange={(e) =>
                            patchDraft(item.id, item, {
                              originalPricePkr: e.target.value,
                              statusMsg: undefined,
                              errorMsg: undefined,
                            })
                          }
                          className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                        />
                      </div>
                    </div>

                    {/* Cover Image Upload + Link */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Photo (Upload or Image Link)
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1890ff] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0">
                          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{d.uploading ? 'Uploading...' : 'Upload Photo'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={d.uploading}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              void handlePhotoSelect(item, file);
                            }}
                            className="sr-only"
                          />
                        </label>
                        <input
                          type="text"
                          value={d.coverImage}
                          placeholder="Paste https:// image URL or upload"
                          onChange={(e) =>
                            patchDraft(item.id, item, {
                              coverImage: e.target.value,
                              statusMsg: undefined,
                              errorMsg: undefined,
                            })
                          }
                          className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                        />
                      </div>
                    </div>

                    {/* Expandable More Text Fields */}
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          patchDraft(item.id, item, { showMoreText: !d.showMoreText })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1890ff] hover:underline cursor-pointer"
                      >
                        {d.showMoreText ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Hide Publisher, Edition &amp; Description</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>Edit Publisher, Edition, ISBN &amp; Description</span>
                          </>
                        )}
                      </button>

                      {d.showMoreText && (
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                                Publisher / Brand
                              </label>
                              <input
                                type="text"
                                value={d.publisher}
                                maxLength={140}
                                onChange={(e) =>
                                  patchDraft(item.id, item, { publisher: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                                Edition / Pack
                              </label>
                              <input
                                type="text"
                                value={d.edition}
                                maxLength={100}
                                onChange={(e) =>
                                  patchDraft(item.id, item, { edition: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                                ISBN / SKU
                              </label>
                              <input
                                type="text"
                                value={d.isbn}
                                maxLength={60}
                                onChange={(e) =>
                                  patchDraft(item.id, item, { isbn: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                                Stock Status
                              </label>
                              <select
                                value={d.availability}
                                onChange={(e) =>
                                  patchDraft(item.id, item, {
                                    availability: e.target.value as AvailabilityStatus,
                                  })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                              >
                                <option value="In Stock">In Stock</option>
                                <option value="Bulk Available">Bulk Available</option>
                                <option value="On Order">On Order</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              Description / Synopsis
                            </label>
                            <textarea
                              rows={2}
                              value={d.synopsis}
                              maxLength={1500}
                              onChange={(e) =>
                                patchDraft(item.id, item, { synopsis: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Feedback + Action Buttons */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {d.errorMsg && (
                      <p className="text-[11px] font-semibold text-rose-600">{d.errorMsg}</p>
                    )}
                    {d.statusMsg && (
                      <p className="text-[11px] font-semibold text-emerald-600 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{d.statusMsg}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {d.confirmDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleRemoveItem(item)}
                              disabled={d.saving}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{isCustom ? 'Delete Forever' : 'Confirm Remove'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                patchDraft(item.id, item, { confirmDelete: false })
                              }
                              className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => patchDraft(item.id, item, { confirmDelete: true })}
                            disabled={d.saving}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        )}

                        {!isCustom && isEdited && (
                          <button
                            type="button"
                            onClick={() => void handleResetItem(item)}
                            disabled={d.saving}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleSaveItem(item)}
                        disabled={d.saving || d.uploading}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{d.saving ? 'Saving...' : 'Save Changes'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Book / Stationery Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-catalog-item-title"
        >
          <div className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Live Storefront Catalog
                </p>
                <h3 id="add-catalog-item-title" className="text-lg font-bold">
                  Add New Book or Office Stationery
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close add item modal"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewItem} className="p-6 space-y-5">
              {/* Item Type Toggle: Book vs Office Stationery */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setNewForm((prev) => ({
                      ...prev,
                      itemType: 'book',
                      category: ALL_CATEGORIES[0],
                      studyLevel: 'medical',
                    }))
                  }
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    newForm.itemType === 'book'
                      ? 'bg-[#1890ff] text-white border-[#1890ff] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Add Book / Novel / Textbook</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setNewForm((prev) => ({
                      ...prev,
                      itemType: 'stationery',
                      category: 'Office & Corporate Stationery',
                      studyLevel: 'stationery',
                    }))
                  }
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    newForm.itemType === 'stationery'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  <span>Add Office Stationery</span>
                </button>
              </div>

              {newForm.errorMsg && (
                <div
                  role="alert"
                  className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                >
                  {newForm.errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                {/* Live 3D Cover Preview */}
                <div className="sm:col-span-4">
                  <p className="text-[11px] font-semibold text-slate-500 mb-2 text-center">
                    Live Store Preview
                  </p>
                  <div className="w-36 mx-auto">
                    {newForm.itemType === 'stationery' && !newPreviewItem.coverImage ? (
                      <StationeryVisual item={newPreviewItem} />
                    ) : (
                      <BookCover book={newPreviewItem} />
                    )}
                  </div>
                </div>

                {/* Form Fields */}
                <div className="sm:col-span-8 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {newForm.itemType === 'stationery' ? 'Stationery Item Name *' : 'Book Title *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={220}
                      value={newForm.title}
                      onChange={(e) => setNewForm((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder={
                        newForm.itemType === 'stationery'
                          ? 'e.g., Double A A4 80gsm Paper Ream (500 Sheets)'
                          : 'e.g., Davidson’s Principles & Practice of Medicine'
                      }
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {newForm.itemType === 'stationery'
                        ? 'Brand / Pack Specification *'
                        : 'Author / Writer Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={180}
                      value={newForm.author}
                      onChange={(e) => setNewForm((prev) => ({ ...prev, author: e.target.value }))}
                      placeholder={
                        newForm.itemType === 'stationery'
                          ? 'e.g., Double A · Box of 5 Reams'
                          : 'e.g., Stuart H. Ralston & Elsevier'
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                    />
                  </div>

                  {newForm.itemType === 'book' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Section / Page
                        </label>
                        <select
                          value={newForm.studyLevel}
                          onChange={(e) => {
                            const lvl = e.target.value as StudyLevel;
                            const match = BOOK_LEVEL_OPTIONS.find((o) => o.value === lvl);
                            setNewForm((prev) => ({
                              ...prev,
                              studyLevel: lvl,
                              category: match ? match.defaultCategory : prev.category,
                            }));
                          }}
                          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                        >
                          {BOOK_LEVEL_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Book Category
                        </label>
                        <select
                          value={newForm.category}
                          onChange={(e) =>
                            setNewForm((prev) => ({
                              ...prev,
                              category: e.target.value as BookCategory,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                        >
                          {ALL_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Office Stationery Group
                      </label>
                      <select
                        value={newForm.stationeryGroup}
                        onChange={(e) =>
                          setNewForm((prev) => ({
                            ...prev,
                            stationeryGroup: e.target.value as StationeryGroup,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                      >
                        {STATIONERY_GROUPS.map((grp) => (
                          <option key={grp} value={grp}>
                            {grp}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Selling Price (Rs.) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={500000}
                        value={newForm.pricePkr}
                        onChange={(e) => setNewForm((prev) => ({ ...prev, pricePkr: e.target.value }))}
                        placeholder="2500"
                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Original MRP (Optional)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500000}
                        value={newForm.originalPricePkr}
                        onChange={(e) =>
                          setNewForm((prev) => ({ ...prev, originalPricePkr: e.target.value }))
                        }
                        placeholder="Optional strike-price"
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Publisher / Brand
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={newForm.publisher}
                    onChange={(e) => setNewForm((prev) => ({ ...prev, publisher: e.target.value }))}
                    placeholder="Oxford / Elsevier / Dollar"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Edition / Pack
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={newForm.edition}
                    onChange={(e) => setNewForm((prev) => ({ ...prev, edition: e.target.value }))}
                    placeholder="2026 Edition / Pack of 10"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ISBN / SKU Code
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={newForm.isbn}
                    onChange={(e) => setNewForm((prev) => ({ ...prev, isbn: e.target.value }))}
                    placeholder="Optional ISBN or SKU"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Photo (Upload JPG/PNG or Paste Link)
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1890ff] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>{newForm.uploading ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={newForm.uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void handleNewFormPhotoSelect(file);
                      }}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    value={newForm.coverImage}
                    onChange={(e) => setNewForm((prev) => ({ ...prev, coverImage: e.target.value }))}
                    placeholder="Optional https:// image URL or uploaded automatically above"
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description / Details
                </label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={newForm.synopsis}
                  onChange={(e) => setNewForm((prev) => ({ ...prev, synopsis: e.target.value }))}
                  placeholder="Short description shown when customers click this book or stationery item..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={newForm.saving || newForm.uploading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{newForm.saving ? 'Publishing...' : 'Publish Item to Storefront'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bulkImportOpen && (
        <AdminBulkImportModal
          adminToken={adminToken}
          onUnauthorized={onUnauthorized}
          onImported={(snapshot, message) => {
            applyServerSnapshot(snapshot);
            setBannerFeedback(message);
          }}
          onClose={() => setBulkImportOpen(false)}
        />
      )}
    </div>
  );
}
