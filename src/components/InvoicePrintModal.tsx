import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Loader2,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import type { BookOrder, BulkQuotation, SalesLedgerEntry } from '../types/books';
import { generateInvoicePdf, generateInvoicePdfBlobUrl } from '../utils/invoicePdf';

export type InvoiceDocumentType = 'invoice' | 'quote' | 'receipt';

export interface InvoiceLineItem {
  id: string;
  title: string;
  details?: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceDraft {
  docType: InvoiceDocumentType;
  docNumber: string;
  issueDate: string;
  dueDate?: string;
  customerName: string;
  organization?: string;
  phone?: string;
  email?: string;
  address?: string;
  paymentMethod?: string;
  statusLabel?: string;
  notes?: string;
  discountPercent: number;
  deliveryMode: 'auto' | 'custom' | 'none';
  customDeliveryPkr: number;
  items: InvoiceLineItem[];
}

export function buildDocNumber(docType: InvoiceDocumentType, ref?: string): string {
  const prefix =
    docType === 'quote' ? 'NBS-QT' : docType === 'receipt' ? 'NBS-RCP' : 'NBS-INV';
  if (ref && ref.trim()) {
    const clean = ref.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(-14).toUpperCase();
    return `${prefix}-${clean}`;
  }
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;
  return `${prefix}-${stamp}`;
}

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function tsToYmd(ts: unknown): string {
  if (ts && typeof ts === 'object') {
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    const ms =
      typeof maybe.toMillis === 'function'
        ? maybe.toMillis()
        : typeof maybe.seconds === 'number'
          ? maybe.seconds * 1000
          : 0;
    if (ms > 0) {
      const d = new Date(ms);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    }
  }
  return todayYmd();
}

export function createBlankInvoiceDraft(docType: InvoiceDocumentType = 'invoice'): InvoiceDraft {
  return {
    docType,
    docNumber: buildDocNumber(docType),
    issueDate: todayYmd(),
    dueDate: '',
    customerName: '',
    organization: '',
    phone: '',
    email: '',
    address: '',
    paymentMethod: docType === 'quote' ? 'School / Institutional PO' : 'Cash on Delivery / Bank Transfer',
    statusLabel: docType === 'quote' ? 'Quotation' : docType === 'receipt' ? 'Paid' : 'Pending',
    notes:
      docType === 'quote'
        ? 'Quotation valid for 14 days. Bulk school and library discounts available on confirmed sets.'
        : 'Thank you for choosing Naimal Book Shop. Please verify parcel contents upon delivery.',
    discountPercent: 0,
    deliveryMode: docType === 'receipt' ? 'none' : 'auto',
    customDeliveryPkr: 0,
    items: [
      {
        id: `line-${Date.now()}`,
        title: '',
        details: '',
        quantity: 1,
        unitPrice: 0,
      },
    ],
  };
}

export function invoiceDraftFromOrder(order: BookOrder): InvoiceDraft {
  const items: InvoiceLineItem[] = (order.items || []).map((item, idx) => ({
    id: `ord-${order.orderId}-${idx}`,
    title: item.title,
    details: item.bookId ? `SKU: ${item.bookId}` : undefined,
    quantity: Math.max(1, Number(item.quantity) || 1),
    unitPrice: Math.max(0, Number(item.unitPrice) || 0),
  }));
  const itemsSubtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const diffDelivery = Math.max(0, Math.round((Number(order.totalAmount) || 0) - itemsSubtotal));

  return {
    docType: order.status === 'delivered' ? 'receipt' : 'invoice',
    docNumber: buildDocNumber(order.status === 'delivered' ? 'receipt' : 'invoice', order.orderId),
    issueDate: tsToYmd(order.createdAt),
    dueDate: '',
    customerName: order.customerName || 'Valued Customer',
    organization: order.organizationName || '',
    phone: order.customerPhone || '',
    email: order.customerEmail || '',
    address: order.shippingAddress || '',
    paymentMethod:
      order.paymentMethod === 'institutional_invoice'
        ? 'Institutional Invoice / Bank Transfer'
        : 'Cash on Delivery (Pakistan)',
    statusLabel: order.status.charAt(0).toUpperCase() + order.status.slice(1),
    notes:
      'Thank you for ordering from Naimal Book Shop. Cash on Delivery is available inside Pakistan only.',
    discountPercent: 0,
    deliveryMode: diffDelivery > 0 ? 'custom' : itemsSubtotal > 10000 ? 'auto' : 'none',
    customDeliveryPkr: diffDelivery,
    items: items.length
      ? items
      : [{ id: 'empty-1', title: `Order ${order.orderId}`, quantity: 1, unitPrice: order.totalAmount || 0 }],
  };
}

export function invoiceDraftFromLedger(entry: SalesLedgerEntry): InvoiceDraft {
  const qty = Math.max(1, Number(entry.quantity) || 1);
  const unitPrice = Math.round(Math.max(0, Number(entry.grossAmountPkr) || 0) / qty);
  const docType: InvoiceDocumentType = entry.type === 'return' ? 'receipt' : 'invoice';

  return {
    docType,
    docNumber: buildDocNumber(docType, entry.orderRef || entry.id),
    issueDate: entry.date || todayYmd(),
    dueDate: '',
    customerName: entry.customerName || 'Valued Customer',
    organization: entry.channel === 'School Bulk' ? entry.customerName : '',
    phone: '',
    email: '',
    address: entry.channel === 'North Karachi Walk-in' ? 'Walk-in Counter — North Karachi Sector 5A/3' : '',
    paymentMethod: entry.channel,
    statusLabel: entry.type === 'return' ? 'Returned / Credit Note' : 'Recorded Sale',
    notes:
      entry.notes?.trim() ||
      'Thank you for shopping at Naimal Book Shop — Your Trusted Partner for All Your Book Requirements.',
    discountPercent: 0,
    deliveryMode: 'none',
    customDeliveryPkr: 0,
    items: [
      {
        id: `led-${entry.id}`,
        title: entry.bookTitle || 'Book Order',
        details: entry.category ? `Category: ${entry.category}` : undefined,
        quantity: qty,
        unitPrice,
      },
    ],
  };
}

export function invoiceDraftFromQuote(quote: BulkQuotation): InvoiceDraft {
  const copies = Math.max(1, Number(quote.estimatedCopies) || 1);
  const categoriesLine = Array.isArray(quote.categories) && quote.categories.length
    ? quote.categories.join(', ')
    : 'Academic & Syllabus Books';

  return {
    docType: 'quote',
    docNumber: buildDocNumber('quote', quote.quoteId),
    issueDate: tsToYmd(quote.createdAt),
    dueDate: '',
    customerName: quote.contactPerson || quote.institutionName,
    organization: quote.institutionName,
    phone: quote.contactPhone || '',
    email: quote.contactEmail || '',
    address: '',
    paymentMethod: 'Institutional PO / Advance Bank Transfer',
    statusLabel: 'Quotation Draft',
    notes:
      quote.notes?.trim() ||
      'Quotation valid for 14 days. Edit line items and add book titles from the catalog picker before printing.',
    discountPercent: 10,
    deliveryMode: 'auto',
    customDeliveryPkr: 0,
    items: [
      {
        id: `qte-${quote.quoteId}`,
        title: `${categoriesLine} (Bulk Supply)`,
        details: `Institution type: ${quote.institutionType}. Add specific titles below using Catalog Picker.`,
        quantity: copies,
        unitPrice: 0,
      },
    ],
  };
}

interface InvoicePrintModalProps {
  initialDraft: InvoiceDraft;
  autoPrint?: boolean;
  onClose: () => void;
}

const DOC_META: Record<
  InvoiceDocumentType,
  { heading: string; badge: string; accent: string }
> = {
  invoice: {
    heading: 'INVOICE',
    badge: 'Official Invoice',
    accent: 'bg-[#1d4ed8]',
  },
  quote: {
    heading: 'QUOTATION',
    badge: 'School & Bulk Quote',
    accent: 'bg-[#0b1f44]',
  },
  receipt: {
    heading: 'RECEIPT',
    badge: 'Payment Receipt',
    accent: 'bg-[#09090b]',
  },
};

export function InvoicePrintModal({
  initialDraft,
  autoPrint = false,
  onClose,
}: InvoicePrintModalProps) {
  const { books } = useCatalog();
  const [draft, setDraft] = useState<InvoiceDraft>(initialDraft);
  const [mode, setMode] = useState<'preview' | 'edit'>(
    initialDraft.items.some((i) => i.unitPrice === 0) ? 'edit' : 'preview'
  );
  const [catalogQuery, setCatalogQuery] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);
  const [printPreviewUrl, setPrintPreviewUrl] = useState<string | null>(null);
  const [preparingPrint, setPreparingPrint] = useState(false);
  const printUrlRef = useRef<string | null>(null);

  // Sync draft when initialDraft changes
  useEffect(() => {
    setDraft(initialDraft);
  }, [initialDraft]);

  // Revoke any created PDF blob URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (printUrlRef.current) {
        URL.revokeObjectURL(printUrlRef.current);
        printUrlRef.current = null;
      }
    };
  }, []);

  // Manage body class for clean @media print isolation
  useEffect(() => {
    document.body.classList.add('naimal-printing-invoice');
    return () => {
      document.body.classList.remove('naimal-printing-invoice');
    };
  }, []);

  // ESC to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const runDownloadPdf = useCallback(
    async (targetDraft: InvoiceDraft, autoPrintPdf = false, customNotice?: string) => {
      setPdfStatus('generating');
      setPdfMessage(null);
      try {
        const filename = await generateInvoicePdf(targetDraft, { autoPrint: autoPrintPdf });
        setPdfStatus('done');
        setPdfMessage(
          customNotice || `Downloaded ${filename} — ready to send on WhatsApp or print.`
        );
        window.setTimeout(() => {
          setPdfStatus((curr) => (curr === 'done' ? 'idle' : curr));
        }, 4500);
      } catch {
        setPdfStatus('error');
        setPdfMessage('Could not create PDF file. Please try again.');
      }
    },
    []
  );

  // Invalidate any stale print preview PDF URL whenever draft details change
  useEffect(() => {
    if (printUrlRef.current) {
      URL.revokeObjectURL(printUrlRef.current);
      printUrlRef.current = null;
      setPrintPreviewUrl(null);
    }
  }, [draft]);

  // If opened from a row's Print Invoice button on a standalone tab, open the print dialog once
  const autoPrintedRef = useRef(false);
  useEffect(() => {
    if (!autoPrint || autoPrintedRef.current) return;
    autoPrintedRef.current = true;

    let isEmbedded = false;
    try {
      isEmbedded = window.self !== window.top;
    } catch {
      isEmbedded = true;
    }

    if (!isEmbedded) {
      // Standalone browser tab supports native print dialog
      window.setTimeout(() => {
        try {
          window.print();
        } catch {
          // User can click Print or Download PDF manually
        }
      }, 250);
    }
  }, [autoPrint]);

  const subtotal = useMemo(
    () =>
      draft.items.reduce(
        (sum, item) => sum + Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitPrice) || 0),
        0
      ),
    [draft.items]
  );

  const discountPct = Math.max(0, Math.min(80, Number(draft.discountPercent) || 0));
  const discountAmount = Math.round((subtotal * discountPct) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  const deliveryFee = useMemo(() => {
    if (draft.deliveryMode === 'none') return 0;
    if (draft.deliveryMode === 'custom') return Math.max(0, Number(draft.customDeliveryPkr) || 0);
    if (afterDiscount === 0) return 0;
    return afterDiscount > 10000 ? 0 : 400;
  }, [draft.deliveryMode, draft.customDeliveryPkr, afterDiscount]);

  const grandTotal = afterDiscount + deliveryFee;
  const totalCopies = draft.items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
  const meta = DOC_META[draft.docType];

  const matchingBooks = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    if (!q) return [];
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [books, catalogQuery]);

  const updateItem = (id: string, patch: Partial<InvoiceLineItem>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeItem = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      items:
        prev.items.length > 1
          ? prev.items.filter((item) => item.id !== id)
          : prev.items,
    }));
  };

  const addBlankLine = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: '',
          details: '',
          quantity: 1,
          unitPrice: 0,
        },
      ],
    }));
  };

  const addBookFromCatalog = (bookId: string) => {
    const book = books.find((b) => b.id === bookId);
    if (!book) return;
    setDraft((prev) => {
      const hasOnlyBlank =
        prev.items.length === 1 && !prev.items[0].title.trim() && prev.items[0].unitPrice === 0;
      const newLine: InvoiceLineItem = {
        id: `cat-${book.id}-${Date.now()}`,
        title: book.title,
        details: [book.edition, book.isbn ? `ISBN ${book.isbn}` : ''].filter(Boolean).join(' · '),
        quantity: 1,
        unitPrice: book.pricePkr,
      };
      return {
        ...prev,
        items: hasOnlyBlank ? [newLine] : [...prev.items, newLine],
      };
    });
    setCatalogQuery('');
  };

  const handleDownloadPdf = () => {
    void runDownloadPdf(draft);
  };

  const handlePrint = async () => {
    if (mode !== 'preview') {
      setMode('preview');
    }

    let isEmbedded = false;
    try {
      isEmbedded = window.self !== window.top;
    } catch {
      isEmbedded = true;
    }

    if (!isEmbedded) {
      try {
        window.print();
        return;
      } catch {
        // Fall through to printable PDF preview tab
      }
    }

    // Embedded preview iframes block window.print() — prepare a real PDF viewer URL without forcing a download
    setPreparingPrint(true);
    setPdfMessage(null);
    try {
      if (printUrlRef.current) {
        URL.revokeObjectURL(printUrlRef.current);
      }
      const { url } = await generateInvoicePdfBlobUrl(draft, { autoPrint: true });
      printUrlRef.current = url;
      setPrintPreviewUrl(url);
    } catch {
      setPdfStatus('error');
      setPdfMessage('Could not prepare printable PDF. Please try Download PDF.');
    } finally {
      setPreparingPrint(false);
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      `*Naimal Book Shop — ${meta.heading}*`,
      `Ref: ${draft.docNumber}`,
      `Date: ${draft.issueDate}`,
      draft.customerName ? `Customer: ${draft.customerName}` : '',
      draft.organization ? `Institution: ${draft.organization}` : '',
      '',
      ...draft.items
        .filter((i) => i.title.trim())
        .map(
          (i, idx) =>
            `${idx + 1}. ${i.title} × ${i.quantity} = Rs. ${(i.quantity * i.unitPrice).toLocaleString()}`
        ),
      '',
      `Subtotal: Rs. ${subtotal.toLocaleString()}`,
      discountAmount > 0 ? `Discount (${discountPct}%): -Rs. ${discountAmount.toLocaleString()}` : '',
      deliveryFee > 0
        ? `Delivery: Rs. ${deliveryFee.toLocaleString()}`
        : draft.deliveryMode === 'auto' && afterDiscount > 10000
          ? 'Delivery: FREE (order above Rs. 10,000)'
          : '',
      `*Grand Total: Rs. ${grandTotal.toLocaleString()}*`,
      '',
      'WhatsApp: +92 341 2170973',
      'North Karachi Sector 5A/3, Karachi, Pakistan',
    ]
      .filter((line) => line !== undefined)
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Clipboard blocked in strict iframe — silent fallback
    }
  };

  const modalContent = (
    <div
      className="naimal-print-backdrop fixed inset-0 z-[120] bg-slate-950/65 backdrop-blur-xs flex items-start justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Invoice and Quotation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="naimal-print-shell w-full max-w-[920px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Action Toolbar (Hidden when printing) */}
        <div className="naimal-no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'preview'
                  ? 'bg-gold-400 text-ink-950'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'edit'
                  ? 'bg-gold-400 text-ink-950'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy WhatsApp Text</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfStatus === 'generating'}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-[#1d4ed8] hover:bg-blue-600 text-white cursor-pointer shadow-sm disabled:opacity-70"
            >
              {pdfStatus === 'generating' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving PDF...</span>
                </>
              ) : pdfStatus === 'done' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-gold-400" />
                  <span>PDF Saved!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handlePrint()}
              disabled={preparingPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gold-400 hover:bg-gold-500 text-ink-950 cursor-pointer disabled:opacity-70"
            >
              {preparingPrint ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Preparing...</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable PDF Option Banner (shown inside preview frames where window.print() is blocked) */}
        {printPreviewUrl && (
          <div className="naimal-no-print px-4 sm:px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-950 space-y-0.5">
              <p className="font-bold">Your invoice is ready to print!</p>
              <p className="text-[11px] text-amber-900">
                This preview window blocks direct printer popups. Open the printable PDF in a new
                tab to use Chrome&apos;s Print button (on your live published site, Print opens directly).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={printPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Printable PDF</span>
              </a>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save File</span>
              </button>
            </div>
          </div>
        )}

        {/* Helpful Tip / Status Bar */}
        <div
          className={`naimal-no-print px-4 sm:px-6 py-2 border-b text-[11px] flex flex-wrap items-center justify-between gap-2 ${
            pdfStatus === 'done'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : pdfStatus === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-blue-50 border-blue-100 text-blue-900'
          }`}
        >
          <span>
            {pdfMessage ? (
              <strong>{pdfMessage}</strong>
            ) : (
              <>
                Click <strong>Download PDF</strong> to save an instant branded A4 PDF for WhatsApp,
                email, or printing.
              </>
            )}
          </span>
          <div className="flex items-center gap-1.5">
            {(['invoice', 'quote', 'receipt'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    docType: t,
                    docNumber: buildDocNumber(t, prev.docNumber.split('-').slice(2).join('-')),
                  }))
                }
                className={`px-2 py-0.5 rounded-md font-bold uppercase text-[10px] cursor-pointer ${
                  draft.docType === t
                    ? 'bg-[#1d4ed8] text-white'
                    : 'bg-white text-slate-600 border border-blue-200 hover:bg-blue-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* EDITOR PANEL (Hidden on Print & Preview) */}
        {mode === 'edit' && (
          <div className="naimal-no-print p-4 sm:p-6 bg-slate-50 border-b border-slate-200 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Document Number
                </label>
                <input
                  type="text"
                  value={draft.docNumber}
                  onChange={(e) => setDraft((p) => ({ ...p, docNumber: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={draft.issueDate}
                  onChange={(e) => setDraft((p) => ({ ...p, issueDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Status Badge
                </label>
                <input
                  type="text"
                  value={draft.statusLabel || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, statusLabel: e.target.value }))}
                  placeholder="Paid / Pending / Quotation"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Customer / Contact Name
                </label>
                <input
                  type="text"
                  value={draft.customerName}
                  onChange={(e) => setDraft((p) => ({ ...p, customerName: e.target.value }))}
                  placeholder="e.g. Mr. Ahmed Khan"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  School / College / Org (Optional)
                </label>
                <input
                  type="text"
                  value={draft.organization || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, organization: e.target.value }))}
                  placeholder="e.g. Beaconhouse North Campus"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  type="text"
                  value={draft.phone || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+92 3xx xxxxxxx"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={draft.email || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                  placeholder="customer@email.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Delivery Address / City
                </label>
                <input
                  type="text"
                  value={draft.address || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, address: e.target.value }))}
                  placeholder="House / Street / Sector, City"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Catalog Picker */}
            <div className="bg-white rounded-xl border border-blue-200/80 p-3.5 space-y-2">
              <label className="block text-[11px] font-bold text-royal-700">
                Quick Add Book from Your Live Catalog
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder="Search book title, author, ISBN, or category..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {matchingBooks.length > 0 && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {matchingBooks.map((book) => (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => addBookFromCatalog(book.id)}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{book.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {book.author} · {book.category}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono font-bold text-[#1d4ed8]">
                        + Rs. {book.pricePkr.toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Editable Line Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Invoice Line Items
                </p>
                <button
                  type="button"
                  onClick={addBlankLine}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1d4ed8] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Custom Row</span>
                </button>
              </div>
              <div className="space-y-2">
                {draft.items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-slate-200"
                  >
                    <div className="col-span-12 sm:col-span-5">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateItem(item.id, { title: e.target.value })}
                        placeholder="Book or item title"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-900"
                      />
                    </div>
                    <div className="col-span-6 sm:col-span-3">
                      <input
                        type="text"
                        value={item.details || ''}
                        onChange={(e) => updateItem(item.id, { details: e.target.value })}
                        placeholder="Edition / ISBN (opt.)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                        }
                        aria-label="Quantity"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-center font-bold"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                        }
                        aria-label="Unit price PKR"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-right font-bold"
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={draft.items.length === 1}
                        aria-label="Remove line item"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals & Terms Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Discount (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={draft.discountPercent}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      discountPercent: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Delivery Fee Rule
                </label>
                <select
                  value={draft.deliveryMode}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      deliveryMode: e.target.value as InvoiceDraft['deliveryMode'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                >
                  <option value="auto">Auto (Rs. 400 / Free &gt; Rs. 10,000)</option>
                  <option value="custom">Custom Delivery Amount</option>
                  <option value="none">No Delivery / Pickup (Rs. 0)</option>
                </select>
              </div>
              {draft.deliveryMode === 'custom' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Custom Delivery (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draft.customDeliveryPkr}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        customDeliveryPkr: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Payment Method
                  </label>
                  <input
                    type="text"
                    value={draft.paymentMethod || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Footer Note / Terms
              </label>
              <textarea
                rows={2}
                value={draft.notes || ''}
                onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
          </div>
        )}

        {/* PRINTABLE A4 SHEET */}
        <div className="p-4 sm:p-8 bg-slate-100/70">
          <div className="naimal-print-sheet max-w-[794px] mx-auto bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden text-slate-900">
            {/* Top Branded Header Bar */}
            <div className={`${meta.accent} text-white px-7 py-6`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                    <img
                      src="/assets/aistudio/NE_Logo_e93a059e.webp"
                      alt="Naimal Book Shop"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                      Naimal Book Shop
                    </h2>
                    <p className="text-xs text-blue-100 font-medium mt-0.5">
                      Your Trusted Partner for All Your Book Requirements
                    </p>
                    <p className="text-[11px] text-blue-100/90 mt-1">
                      North Karachi Sector 5A/3, Karachi, Pakistan
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-gold-400 text-ink-950 text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                    {meta.badge}
                  </span>
                  <p className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white leading-none">
                    {meta.heading}
                  </p>
                  <p className="font-mono text-xs text-blue-100 mt-1.5">{draft.docNumber}</p>
                </div>
              </div>
            </div>

            {/* Golden Accent Strip */}
            <div className="h-1.5 bg-gold-400 w-full" />

            {/* Sheet Body */}
            <div className="px-7 py-6 space-y-6">
              {/* Contact & Bill To Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-5 border-b border-slate-200">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {draft.docType === 'quote' ? 'Prepared For' : 'Billed To'}
                  </p>
                  <p className="text-base font-bold text-slate-900">
                    {draft.customerName || 'Valued Customer'}
                  </p>
                  {draft.organization && (
                    <p className="text-xs font-semibold text-[#1d4ed8]">{draft.organization}</p>
                  )}
                  {draft.address && (
                    <p className="text-xs text-slate-600 leading-relaxed">{draft.address}</p>
                  )}
                  {(draft.phone || draft.email) && (
                    <p className="text-xs text-slate-600">
                      {[draft.phone, draft.email].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="sm:text-right space-y-1.5 text-xs">
                  <div className="flex sm:justify-end gap-2">
                    <span className="text-slate-400 font-semibold">Date:</span>
                    <span className="font-mono font-bold text-slate-800">{draft.issueDate}</span>
                  </div>
                  <div className="flex sm:justify-end gap-2">
                    <span className="text-slate-400 font-semibold">Status:</span>
                    <span className="font-bold text-slate-900">{draft.statusLabel || meta.badge}</span>
                  </div>
                  {draft.paymentMethod && (
                    <div className="flex sm:justify-end gap-2">
                      <span className="text-slate-400 font-semibold">Payment:</span>
                      <span className="font-semibold text-slate-800">{draft.paymentMethod}</span>
                    </div>
                  )}
                  <div className="pt-1 text-[11px] text-slate-500">
                    <p>WhatsApp: <strong className="text-slate-800">+92 341 2170973</strong></p>
                    <p>naimalenterprices2026@gmail.com</p>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-2.5 pl-3 pr-2 rounded-l-lg w-8">#</th>
                      <th className="py-2.5 px-2">Book / Item Description</th>
                      <th className="py-2.5 px-2 text-center w-16">Qty</th>
                      <th className="py-2.5 px-2 text-right w-28">Unit Price</th>
                      <th className="py-2.5 pl-2 pr-3 text-right rounded-r-lg w-32">Amount (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {draft.items.map((item, idx) => {
                      const lineTotal =
                        Math.max(0, Number(item.quantity) || 0) *
                        Math.max(0, Number(item.unitPrice) || 0);
                      return (
                        <tr key={item.id}>
                          <td className="py-3 pl-3 pr-2 font-mono text-slate-400 align-top">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-2 align-top">
                            <p className="font-bold text-slate-900">
                              {item.title || 'Untitled Book / Item'}
                            </p>
                            {item.details && (
                              <p className="text-[11px] text-slate-500 mt-0.5">{item.details}</p>
                            )}
                          </td>
                          <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 align-top">
                            {item.quantity}
                          </td>
                          <td className="py-3 px-2 text-right font-mono text-slate-700 align-top tabular-nums">
                            Rs. {Number(item.unitPrice || 0).toLocaleString()}
                          </td>
                          <td className="py-3 pl-2 pr-3 text-right font-mono font-bold text-slate-900 align-top tabular-nums">
                            Rs. {lineTotal.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="flex flex-col sm:flex-row justify-between gap-6 pt-2">
                <div className="flex-1 text-[11px] text-slate-600 space-y-2">
                  <div className="bg-blue-50/70 border border-blue-100 rounded-lg p-3 space-y-1">
                    <p className="font-bold text-slate-900 text-xs">Total Copies / Items: {totalCopies}</p>
                    <p>
                      Standard delivery inside Pakistan is <strong>Rs. 400</strong> for orders up to
                      Rs. 10,000, and <strong>FREE</strong> above Rs. 10,000.
                    </p>
                    <p>
                      Cash on Delivery (COD) is available inside Pakistan only. International orders
                      are confirmed via advance payment on WhatsApp.
                    </p>
                  </div>
                  {draft.notes && (
                    <p className="text-slate-500 italic">Note: {draft.notes}</p>
                  )}
                </div>

                <div className="w-full sm:w-64 space-y-1.5 text-xs shrink-0">
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      Rs. {subtotal.toLocaleString()}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between py-1 text-emerald-700">
                      <span>Bulk Discount ({discountPct}%)</span>
                      <span className="font-mono font-bold tabular-nums">
                        -Rs. {discountAmount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Delivery</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {deliveryFee === 0 ? 'FREE / Rs. 0' : `Rs. ${deliveryFee.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2.5 px-3 mt-1 rounded-lg bg-slate-900 text-white">
                    <span className="font-bold uppercase tracking-wider text-[11px]">
                      Grand Total
                    </span>
                    <span className="font-mono font-extrabold text-base text-gold-400 tabular-nums">
                      Rs. {grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signature & Footer */}
              <div className="pt-8 mt-6 border-t border-slate-200 flex flex-wrap items-end justify-between gap-6">
                <div className="text-[11px] text-slate-500">
                  <p className="font-bold text-slate-800">Thank you for your business!</p>
                  <p>For inquiries, bulk school lists &amp; overseas dispatch: +92 341 2170973</p>
                </div>
                <div className="text-center min-w-[180px]">
                  <div className="border-b border-slate-400 h-9 mb-1" />
                  <p className="text-xs font-bold text-slate-900">Mr. Waqas Ali</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                    Proprietor · Naimal Book Shop
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
