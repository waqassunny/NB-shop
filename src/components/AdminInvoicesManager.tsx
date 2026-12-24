import React, { useMemo, useState } from 'react';
import {
  Building2,
  FilePlus2,
  FileText,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
} from 'lucide-react';
import type { BookOrder, BulkQuotation, SalesLedgerEntry } from '../types/books';
import {
  type InvoiceDraft,
  createBlankInvoiceDraft,
  invoiceDraftFromLedger,
  invoiceDraftFromOrder,
  invoiceDraftFromQuote,
} from './InvoicePrintModal';

interface AdminInvoicesManagerProps {
  adminOrders: BookOrder[];
  adminQuotes: BulkQuotation[];
  ledgerEntries: SalesLedgerEntry[];
  canViewLedger?: boolean;
  onOpenInvoice: (draft: InvoiceDraft, autoPrint?: boolean) => void;
}

type InvoiceSourceTab = 'orders' | 'quotes' | 'ledger';

export function AdminInvoicesManager({
  adminOrders,
  adminQuotes,
  ledgerEntries,
  canViewLedger = true,
  onOpenInvoice,
}: AdminInvoicesManagerProps) {
  const [sourceTab, setSourceTab] = useState<InvoiceSourceTab>('orders');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    if (!q) return adminOrders;
    return adminOrders.filter(
      (o) =>
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.organizationName || '').toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
    );
  }, [adminOrders, q]);

  const filteredQuotes = useMemo(() => {
    if (!q) return adminQuotes;
    return adminQuotes.filter(
      (qt) =>
        qt.quoteId.toLowerCase().includes(q) ||
        qt.institutionName.toLowerCase().includes(q) ||
        qt.contactPerson.toLowerCase().includes(q) ||
        qt.contactPhone.toLowerCase().includes(q)
    );
  }, [adminQuotes, q]);

  const filteredLedger = useMemo(() => {
    if (!q) return ledgerEntries;
    return ledgerEntries.filter(
      (e) =>
        e.orderRef.toLowerCase().includes(q) ||
        e.customerName.toLowerCase().includes(q) ||
        e.bookTitle.toLowerCase().includes(q)
    );
  }, [ledgerEntries, q]);

  return (
    <div className="space-y-5">
      {/* Top Action Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Printable Invoices, Receipts &amp; School Quotations
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Generate neat A4 invoices branded with <strong>Naimal Book Shop</strong> logo, contact
            details, and totals—ready to print or save as PDF for parents, schools, and bulk orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenInvoice(createBlankInvoiceDraft('invoice'), false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenInvoice(createBlankInvoiceDraft('quote'), false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold cursor-pointer border border-ink-950/10"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>New School Quote</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenInvoice(createBlankInvoiceDraft('receipt'), false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Walk-in Receipt</span>
          </button>
        </div>
      </div>

      {/* Source Records Browser */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSourceTab('orders')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                sourceTab === 'orders'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Online Orders ({adminOrders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('quotes')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                sourceTab === 'quotes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>School Quotes ({adminQuotes.length})</span>
            </button>
            {canViewLedger && (
              <button
                type="button"
                onClick={() => setSourceTab('ledger')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  sourceTab === 'ledger'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>POS / Bulk Sales ({ledgerEntries.length})</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, school, ref..."
              className="w-56 pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
            />
          </div>
        </div>

        {/* Orders List */}
        {sourceTab === 'orders' && (
          <div className="space-y-2.5">
            {filteredOrders.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">
                No online orders found. You can still create any invoice above with{' '}
                <strong>New Invoice</strong>.
              </p>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order.orderId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/60"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-bold uppercase">
                        {order.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {order.orderId} · {order.items.length} item(s) · {order.customerPhone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono font-bold text-sm text-slate-900">
                      Rs. {order.totalAmount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(invoiceDraftFromOrder(order), false)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(invoiceDraftFromOrder(order), true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Invoice</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Quotes List */}
        {sourceTab === 'quotes' && (
          <div className="space-y-2.5">
            {filteredQuotes.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">
                No school bulk quote requests yet. Click <strong>New School Quote</strong> above to
                build a custom quotation anytime.
              </p>
            ) : (
              filteredQuotes.map((quote) => (
                <div
                  key={quote.quoteId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/60"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{quote.institutionName}</p>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                        {quote.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {quote.contactPerson} · {quote.estimatedCopies} copies ·{' '}
                      {quote.categories.join(', ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenInvoice(invoiceDraftFromQuote(quote), false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold cursor-pointer shrink-0 border border-ink-950/10"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Prepare &amp; Print Quote</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Ledger Sales List */}
        {canViewLedger && sourceTab === 'ledger' && (
          <div className="space-y-2.5">
            {filteredLedger.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">
                No POS or bulk ledger entries logged yet.
              </p>
            ) : (
              filteredLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/60"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {entry.customerName}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          entry.type === 'sale'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {entry.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {entry.date} · {entry.orderRef} · {entry.bookTitle} (×{entry.quantity})
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono font-bold text-sm text-slate-900">
                      Rs. {entry.grossAmountPkr.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(invoiceDraftFromLedger(entry), true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
