import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { CatalogSnapshotPayload } from '../contexts/CatalogContext';
import type { AvailabilityStatus, BookCategory, BookItem, StudyLevel } from '../types/books';
import { BookCover } from './BookCover';

interface AdminBulkImportModalProps {
  adminToken: string;
  onUnauthorized: () => void;
  onImported: (snapshot: CatalogSnapshotPayload, message: string) => void;
  onClose: () => void;
}

interface ParsedImportRow {
  rowNum: number;
  title: string;
  author: string;
  pricePkr: number;
  originalPricePkr?: number;
  studyLevel: StudyLevel;
  category: BookCategory;
  publisher: string;
  edition: string;
  isbn: string;
  availability: AvailabilityStatus;
  coverImage: string;
  synopsis: string;
  coverStatus?: 'found' | 'missing';
  issue?: string;
}

const LEVEL_OPTIONS: { value: StudyLevel; label: string; defaultCategory: BookCategory }[] = [
  { value: 'olevel', label: 'O Level', defaultCategory: 'O Level and A Level Books' },
  { value: 'alevel', label: 'A Level', defaultCategory: 'O Level and A Level Books' },
  { value: 'children', label: 'Children', defaultCategory: 'School and College Textbooks' },
  { value: 'university', label: 'University', defaultCategory: 'University and Academic Books' },
  { value: 'medical', label: 'Medical & Nursing', defaultCategory: 'Medical & Nursing Books' },
  { value: 'novels', label: 'Novels', defaultCategory: 'Novels & Literary Fiction' },
  { value: 'stationery', label: 'Stationery', defaultCategory: 'Office & Corporate Stationery' },
];

function normKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getField(row: Record<string, unknown>, aliases: string[]): string {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    const target = normKey(alias);
    for (const [k, v] of entries) {
      if (normKey(k) === target && v !== undefined && v !== null) {
        const s = String(v).trim();
        if (s) return s;
      }
    }
  }
  return '';
}

function parsePrice(raw: string): number {
  const cleaned = raw.replace(/rs\.?|pkr|,|\s/gi, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function inferLevel(rawLevel: string, rawCategory: string, title: string): StudyLevel {
  const text = `${rawLevel} ${rawCategory} ${title}`.toLowerCase();
  if (/stationery|paper|pen|file|folder|diary|thermal/.test(text)) return 'stationery';
  if (/nursing|medical|mbbs|pharmacology|anatomy|bds|clinical|bsn/.test(text)) return 'medical';
  if (/novel|fiction|urdu|peer|hayat|jannat|namal|literature|story/.test(text)) return 'novels';
  if (/a[\s-]?level|as\s*&\s*a/.test(text)) return 'alevel';
  if (/o[\s-]?level|igcse|cambridge/.test(text)) return 'olevel';
  if (/child|kids|primary|grade\s*[1-5]|phonics|nursery|kg|junior/.test(text)) return 'children';
  return 'university';
}

function inferCategory(rawCategory: string, level: StudyLevel): BookCategory {
  const c = rawCategory.trim().toLowerCase();
  if (level === 'stationery') return 'Office & Corporate Stationery';
  if (c.includes('law')) return 'Law Books';
  if (c.includes('business') || c.includes('manage') || c.includes('account')) {
    return 'Business and Management Books';
  }
  if (c.includes('computer') || c.includes('it') || c.includes('software')) {
    return 'Computer Science and IT Books';
  }
  if (c.includes('med') || c.includes('nurs')) return 'Medical & Nursing Books';
  if (c.includes('cambridge')) return 'Cambridge Curriculum Books';
  if (c.includes('o level') || c.includes('a level') || c.includes('igcse')) {
    return 'O Level and A Level Books';
  }
  if (c.includes('novel') || c.includes('fiction')) return 'Novels & Literary Fiction';
  if (c.includes('school') || c.includes('college')) return 'School and College Textbooks';
  if (c.includes('general') || c.includes('reference')) {
    return 'General Knowledge and Reference Books';
  }
  return LEVEL_OPTIONS.find((l) => l.value === level)?.defaultCategory ?? 'University and Academic Books';
}

function inferAvailability(raw: string): AvailabilityStatus {
  const v = raw.toLowerCase();
  if (v.includes('bulk')) return 'Bulk Available';
  if (v.includes('order') || v.includes('out')) return 'On Order';
  return 'In Stock';
}

function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/api/catalog/uploads/')) return true;
  if (trimmed.startsWith('https://')) {
    try {
      return new URL(trimmed).protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

function probeImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(false), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 20);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}

export function AdminBulkImportModal({
  adminToken,
  onUnauthorized,
  onImported,
  onClose,
}: AdminBulkImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [fetchingCovers, setFetchingCovers] = useState(false);
  const [importing, setImporting] = useState(false);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const validRows = useMemo(() => rows.filter((r) => !r.issue), [rows]);
  const invalidCount = rows.length - validRows.length;

  const handleDownloadTemplate = async () => {
    setErrorMsg(null);
    const XLSX = await import('xlsx');
    const templateRows = [
      {
        Title: 'Cambridge IGCSE & O Level Biology Coursebook',
        Author: 'Mary Jones',
        'Price PKR': 4200,
        'Original MRP': 4800,
        Level: 'olevel',
        Category: 'O Level and A Level Books',
        Publisher: 'Cambridge University Press',
        Edition: '4th Edition',
        ISBN: '9781108936767',
        Availability: 'In Stock',
        'Image URL': '',
        Description: 'Complete syllabus coverage for Cambridge O Level & IGCSE Biology.',
      },
      {
        Title: 'Fundamentals of Nursing',
        Author: 'Patricia Potter',
        'Price PKR': 5500,
        'Original MRP': 6200,
        Level: 'medical',
        Category: 'Medical & Nursing Books',
        Publisher: 'Elsevier',
        Edition: '11th Edition',
        ISBN: '9780323810340',
        Availability: 'Bulk Available',
        'Image URL': '',
        Description: 'Essential BSN nursing textbook for theory and clinical practice.',
      },
      {
        Title: 'Namal',
        Author: 'Nimra Ahmed',
        'Price PKR': 2400,
        'Original MRP': 2800,
        Level: 'novels',
        Category: 'Novels & Literary Fiction',
        Publisher: 'Ilm-o-Irfan Publishers',
        Edition: 'Hardcover Edition',
        ISBN: '',
        Availability: 'In Stock',
        'Image URL': '',
        Description: 'Bestselling Urdu novel by Nimra Ahmed.',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    worksheet['!cols'] = [
      { wch: 42 },
      { wch: 22 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 28 },
      { wch: 26 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 34 },
      { wch: 45 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Books');
    XLSX.writeFile(workbook, 'Naimal-Book-Shop-Upload-Template.xlsx');
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setParsing(true);
    setFileName(file.name);

    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('The uploaded spreadsheet appears to be empty.');
      }
      const sheet = workbook.Sheets[firstSheetName];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
      });

      if (rawJson.length === 0) {
        throw new Error('No book rows found. Please fill in rows below the header line.');
      }

      const parsed: ParsedImportRow[] = rawJson.slice(0, 250).map((raw, idx) => {
        const title = getField(raw, ['Title', 'Book Title', 'Book Name', 'Name', 'Item']);
        const author = getField(raw, ['Author', 'Writer', 'Author Name', 'Brand', 'Subtitle']) || 'Naimal Verified Supply';
        const pricePkr = parsePrice(getField(raw, ['Price PKR', 'Price', 'Selling Price', 'Rate', 'Amount']));
        const origRaw = parsePrice(getField(raw, ['Original MRP', 'MRP', 'Original Price', 'List Price']));
        const rawLevel = getField(raw, ['Level', 'Study Level', 'Class', 'Department']);
        const rawCategory = getField(raw, ['Category', 'Subject', 'Type']);
        const studyLevel = inferLevel(rawLevel, rawCategory, title);
        const category = inferCategory(rawCategory, studyLevel);
        const publisher = getField(raw, ['Publisher', 'Press']) || 'Naimal Verified Supply';
        const edition = getField(raw, ['Edition', 'Year']) || '2026 Edition';
        const isbn = getField(raw, ['ISBN', 'ISBN13', 'ISBN10', 'SKU', 'Code']);
        const availability = inferAvailability(getField(raw, ['Availability', 'Stock', 'Status']));
        const rawImg = getField(raw, ['Image URL', 'Image', 'Cover', 'Cover URL', 'Photo', 'Photo URL']);
        const coverImage = isSafeImageUrl(rawImg) ? rawImg.trim() : '';
        const synopsis = getField(raw, ['Description', 'Synopsis', 'Summary', 'Notes']);

        let issue: string | undefined;
        if (title.length < 2) issue = 'Missing title';
        else if (pricePkr < 1 || pricePkr > 500_000) issue = 'Missing/invalid price';

        return {
          rowNum: idx + 2,
          title,
          author,
          pricePkr,
          ...(origRaw > pricePkr ? { originalPricePkr: origRaw } : {}),
          studyLevel,
          category,
          publisher,
          edition,
          isbn,
          availability,
          coverImage,
          synopsis,
          issue,
        };
      });

      setRows(parsed);
      if (rawJson.length > 250) {
        setInfoMsg('Only the first 250 rows were loaded. You can upload remaining books in a second batch.');
      }
    } catch (err) {
      setRows([]);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not read that file. Please upload a valid .xlsx, .xls, or .csv file.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleAutoFetchCovers = async () => {
    const candidates = rows.filter(
      (r) => !r.coverImage && r.isbn.replace(/[^0-9xX]/g, '').length >= 10
    );
    if (candidates.length === 0) {
      setInfoMsg('No rows with a 10 or 13 digit ISBN need covers right now.');
      return;
    }

    setFetchingCovers(true);
    setErrorMsg(null);
    let foundCount = 0;

    const updated = [...rows];
    for (let i = 0; i < updated.length; i++) {
      const r = updated[i];
      if (r.coverImage) continue;
      const cleanIsbn = r.isbn.replace(/[^0-9xX]/g, '');
      if (cleanIsbn.length < 10) continue;
      const url = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(cleanIsbn)}-M.jpg?default=false`;
      const ok = await probeImage(url);
      if (ok) {
        updated[i] = { ...r, coverImage: url, coverStatus: 'found' };
        foundCount++;
      } else {
        updated[i] = { ...r, coverStatus: 'missing' };
      }
    }

    setRows(updated);
    setFetchingCovers(false);
    setInfoMsg(
      foundCount > 0
        ? `Found ${foundCount} real book cover${foundCount === 1 ? '' : 's'} automatically from ISBN! Remaining titles will display our crisp branded 3D cover.`
        : 'No matching Open Library covers were found for those ISBNs — your books will display our branded 3D covers automatically.'
    );
  };

  const updateRow = (idx: number, patch: Partial<ParsedImportRow>) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const next = { ...r, ...patch };
        if (patch.studyLevel) {
          next.category = inferCategory('', patch.studyLevel);
        }
        next.issue =
          next.title.trim().length < 2
            ? 'Missing title'
            : next.pricePkr < 1 || next.pricePkr > 500_000
              ? 'Missing/invalid price'
              : undefined;
        return next;
      })
    );
  };

  const handleImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch('/api/admin/catalog/bulk-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          skipDuplicates,
          items: validRows.map((r) => ({
            title: r.title,
            author: r.author,
            pricePkr: r.pricePkr,
            originalPricePkr: r.originalPricePkr,
            studyLevel: r.studyLevel,
            category: r.category,
            publisher: r.publisher,
            edition: r.edition,
            isbn: r.isbn,
            availability: r.availability,
            coverImage: r.coverImage,
            synopsis: r.synopsis,
          })),
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json()) as CatalogSnapshotPayload & {
        importedCount?: number;
        skippedRows?: { row: number; title: string; reason: string }[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not import books.');
      }

      const skippedCount = data.skippedRows?.length ?? 0;
      const msg =
        skippedCount > 0
          ? `Uploaded ${data.importedCount ?? validRows.length} books live to your storefront (${skippedCount} skipped as duplicates or invalid).`
          : `Uploaded ${data.importedCount ?? validRows.length} books live to your storefront!`;
      onImported(data, msg);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulk upload failed. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Bulk Excel and CSV Book Upload"
      onClick={(e) => {
        if (e.target === e.currentTarget && !importing) onClose();
      }}
    >
      <div className="w-full max-w-[1040px] max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">
                Bulk Upload Books from Excel / CSV
              </h3>
              <p className="text-[11px] text-slate-300">
                Upload up to 250 books at once with title, author, price, ISBN, and cover photos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk upload modal"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Step 1 + Step 2 Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-900">1. Download Excel Template</p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Get our ready-made <strong>.xlsx</strong> sheet with columns for Title, Author, Price,
                MRP, Level, Category, ISBN, and Image URL (plus 3 sample rows).
              </p>
              <button
                type="button"
                onClick={() => void handleDownloadTemplate()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Excel Template</span>
              </button>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4 space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">2. Upload Your Filled File</p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Supports <strong>.xlsx</strong>, <strong>.xls</strong>, and <strong>.csv</strong>{' '}
                  files. You&apos;ll preview every book before publishing.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    void handleFileChange(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={parsing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {parsing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{fileName ? 'Choose Different File' : 'Upload Excel / CSV'}</span>
                </button>
                {fileName && (
                  <span className="text-[11px] font-mono text-emerald-900 truncate max-w-[180px]">
                    {fileName}
                  </span>
                )}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#1d4ed8]" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Preview Table */}
          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {validRows.length} Ready
                  </span>
                  {invalidCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {invalidCount} Need Fix
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Skip duplicate titles/ISBNs</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleAutoFetchCovers()}
                    disabled={fetchingCovers}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {fetchingCovers ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>{fetchingCovers ? 'Searching Covers...' : 'Auto-Find Covers by ISBN'}</span>
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3 w-14">Cover</th>
                      <th className="py-2.5 px-3">Title &amp; Author</th>
                      <th className="py-2.5 px-3 w-36">Level</th>
                      <th className="py-2.5 px-3 w-28">Price (PKR)</th>
                      <th className="py-2.5 px-3 w-48">Image URL (Optional)</th>
                      <th className="py-2.5 px-3 w-24">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r, idx) => {
                      const previewBook: BookItem = {
                        id: `prev-${idx}`,
                        title: r.title || 'Book Title',
                        author: r.author || 'Author',
                        category: r.category,
                        studyLevel: r.studyLevel,
                        publisher: r.publisher,
                        isbn: r.isbn || 'NEW',
                        edition: r.edition,
                        pages: 300,
                        binding: 'Paperback',
                        pricePkr: r.pricePkr || 1000,
                        rating: 4.9,
                        reviewCount: 1,
                        availability: r.availability,
                        coverImage: r.coverImage || undefined,
                        synopsis: r.synopsis,
                        coverPalette:
                          r.studyLevel === 'medical'
                            ? { bg: '#0F4C5C', accent: '#2DD4BF', text: '#FFFFFF', motif: 'crest' }
                            : r.studyLevel === 'novels'
                              ? { bg: '#3B0764', accent: '#FACC15', text: '#FFFFFF', motif: 'folio' }
                              : { bg: '#0B1F44', accent: '#FACC15', text: '#FFFFFF', motif: 'grid' },
                      };
                      return (
                        <tr key={`imp-${r.rowNum}-${idx}`} className={r.issue ? 'bg-rose-50/50' : ''}>
                          <td className="py-2.5 px-3">
                            <div className="w-10">
                              <BookCover book={previewBook} />
                            </div>
                          </td>
                          <td className="py-2.5 px-3 min-w-[200px]">
                            <p className="font-bold text-slate-900 line-clamp-1">
                              {r.title || '(Missing title)'}
                            </p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">
                              {r.author} {r.isbn ? `· ISBN ${r.isbn}` : ''}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={r.studyLevel}
                              onChange={(e) =>
                                updateRow(idx, { studyLevel: e.target.value as StudyLevel })
                              }
                              aria-label={`Level for row ${r.rowNum}`}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold"
                            >
                              {LEVEL_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={1}
                              value={r.pricePkr || ''}
                              onChange={(e) =>
                                updateRow(idx, { pricePkr: Math.max(0, Number(e.target.value) || 0) })
                              }
                              aria-label={`Price for row ${r.rowNum}`}
                              className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="url"
                              value={r.coverImage}
                              onChange={(e) =>
                                updateRow(idx, { coverImage: e.target.value.trim() })
                              }
                              placeholder="https://... (optional)"
                              aria-label={`Image URL for row ${r.rowNum}`}
                              className="w-44 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px]"
                            />
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {r.issue ? (
                              <span className="text-[10px] font-bold text-rose-700">{r.issue}</span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700">
                                {r.coverStatus === 'found' ? 'Cover Found' : 'Ready'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-slate-500">
                Tip: Books with an <strong>Image URL</strong> (or found by ISBN) display their real
                cover image. Books without an image link automatically show our clean branded 3D
                cover and you can upload a photo anytime later.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={validRows.length === 0 || importing}
            onClick={() => void handleImport()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {importing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading Books...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>
                  Import {validRows.length > 0 ? `${validRows.length} ` : ''}Books to Storefront
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
