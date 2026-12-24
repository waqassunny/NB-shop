import { jsPDF } from 'jspdf';
import type { InvoiceDraft } from '../components/InvoicePrintModal';

async function loadLogoPngDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const ratio = Math.min(size / img.width, size / img.height) * 0.88;
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/assets/aistudio/NE_Logo_e93a059e.webp';
  });
}

function getHeaderColors(docType: InvoiceDraft['docType']): {
  rgb: [number, number, number];
  heading: string;
  badge: string;
} {
  if (docType === 'quote') {
    return { rgb: [11, 31, 68], heading: 'QUOTATION', badge: 'SCHOOL & BULK QUOTE' };
  }
  if (docType === 'receipt') {
    return { rgb: [9, 9, 11], heading: 'RECEIPT', badge: 'PAYMENT RECEIPT' };
  }
  return { rgb: [29, 78, 216], heading: 'INVOICE', badge: 'OFFICIAL INVOICE' };
}

function formatPkr(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-US')}`;
}

export interface GenerateInvoicePdfOptions {
  autoPrint?: boolean;
}

async function buildInvoicePdfDoc(
  draft: InvoiceDraft,
  options: GenerateInvoicePdfOptions = {}
): Promise<{ doc: jsPDF; filename: string }> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;
  const { rgb: headerRgb, heading, badge } = getHeaderColors(draft.docType);

  // Header Banner
  doc.setFillColor(headerRgb[0], headerRgb[1], headerRgb[2]);
  doc.rect(0, 0, pageW, 38, 'F');

  // Golden Accent Strip
  doc.setFillColor(250, 204, 21);
  doc.rect(0, 38, pageW, 2.2, 'F');

  // Logo card
  const logoData = await loadLogoPngDataUrl();
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, 8, 22, 22, 3, 3, 'F');
  if (logoData) {
    doc.addImage(logoData, 'PNG', margin + 1.2, 9.2, 19.6, 19.6);
  } else {
    doc.setTextColor(29, 78, 216);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('NBS', margin + 11, 21, { align: 'center' });
  }

  // Shop Identity
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Naimal Book Shop', margin + 27, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text('Your Trusted Partner for All Your Book Requirements', margin + 27, 21.8);
  doc.text('North Karachi Sector 5A/3, Karachi, Pakistan', margin + 27, 26.8);

  // Right Badge & Heading
  doc.setFillColor(250, 204, 21);
  doc.roundedRect(pageW - margin - 40, 8.5, 40, 5.5, 1.5, 1.5, 'F');
  doc.setTextColor(9, 9, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text(badge, pageW - margin - 20, 12.2, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(heading, pageW - margin, 22.8, { align: 'right' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text(draft.docNumber || 'NBS-INV', pageW - margin, 28.5, { align: 'right' });

  // Bill To & Metadata Row
  let y = 50;
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(draft.docType === 'quote' ? 'PREPARED FOR' : 'BILLED TO', margin, y);

  let leftY = y + 5.5;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(draft.customerName || 'Valued Customer', margin, leftY);
  leftY += 5;

  if (draft.organization) {
    doc.setTextColor(29, 78, 216);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(draft.organization, margin, leftY);
    leftY += 4.5;
  }

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  if (draft.address) {
    const addrLines = doc.splitTextToSize(draft.address, 95) as string[];
    doc.text(addrLines, margin, leftY);
    leftY += addrLines.length * 4;
  }
  const contactLine = [draft.phone, draft.email].filter(Boolean).join('  |  ');
  if (contactLine) {
    doc.text(contactLine, margin, leftY);
    leftY += 4.5;
  }

  // Right Meta Column
  const rightLabelX = pageW - margin - 52;
  let rightY = y;
  const metaRows: [string, string][] = [
    ['Date:', draft.issueDate || '-'],
    ['Status:', draft.statusLabel || badge],
    ['Payment:', draft.paymentMethod || 'COD / Bank Transfer'],
  ];
  for (const [label, value] of metaRows) {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(label, rightLabelX, rightY);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    const valLines = doc.splitTextToSize(value, 38) as string[];
    doc.text(valLines, pageW - margin, rightY, { align: 'right' });
    rightY += Math.max(4.8, valLines.length * 4);
  }
  rightY += 1.5;
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('WhatsApp: +92 341 2170973', pageW - margin, rightY, { align: 'right' });
  rightY += 4;
  doc.text('naimalenterprices2026@gmail.com', pageW - margin, rightY, { align: 'right' });

  y = Math.max(leftY, rightY) + 7;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);
  y += 6;

  // Table Column Definitions
  const colIdx = margin + 3;
  const colDesc = margin + 12;
  const colQty = pageW - margin - 68;
  const colUnit = pageW - margin - 38;
  const colTotal = pageW - margin - 3;

  const drawTableHeader = (startY: number) => {
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, startY, contentW, 8.5, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('#', colIdx, startY + 5.5);
    doc.text('BOOK / ITEM DESCRIPTION', colDesc, startY + 5.5);
    doc.text('QTY', colQty, startY + 5.5, { align: 'center' });
    doc.text('UNIT PRICE', colUnit, startY + 5.5, { align: 'right' });
    doc.text('AMOUNT (PKR)', colTotal, startY + 5.5, { align: 'right' });
    return startY + 10.5;
  };

  y = drawTableHeader(y);

  // Rows
  let subtotal = 0;
  let totalCopies = 0;
  const items = draft.items.length
    ? draft.items
    : [{ id: 'empty', title: 'Untitled Item', quantity: 1, unitPrice: 0 }];

  items.forEach((item, idx) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unit = Math.max(0, Number(item.unitPrice) || 0);
    const lineTotal = qty * unit;
    subtotal += lineTotal;
    totalCopies += qty;

    const titleLines = doc.splitTextToSize(item.title || 'Untitled Book / Item', 90) as string[];
    const detailLines = item.details
      ? (doc.splitTextToSize(item.details, 90) as string[])
      : [];
    const rowH = Math.max(10, titleLines.length * 4.2 + detailLines.length * 3.6 + 5);

    if (y + rowH > pageH - 60) {
      doc.addPage();
      y = drawTableHeader(16);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 1.5, contentW, rowH, 'F');
    }

    doc.setTextColor(148, 163, 184);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.text(String(idx + 1), colIdx, y + 3.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text(titleLines, colDesc, y + 3.5);

    if (detailLines.length > 0) {
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.text(detailLines, colDesc, y + 3.5 + titleLines.length * 4.1);
    }

    doc.setTextColor(30, 41, 59);
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.text(String(qty), colQty, y + 3.5, { align: 'center' });

    doc.setFont('courier', 'normal');
    doc.text(formatPkr(unit), colUnit, y + 3.5, { align: 'right' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('courier', 'bold');
    doc.text(formatPkr(lineTotal), colTotal, y + 3.5, { align: 'right' });

    y += rowH;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, y - 1.5, pageW - margin, y - 1.5);
  });

  // Totals Section
  const discountPct = Math.max(0, Math.min(80, Number(draft.discountPercent) || 0));
  const discountAmount = Math.round((subtotal * discountPct) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryFee =
    draft.deliveryMode === 'none'
      ? 0
      : draft.deliveryMode === 'custom'
        ? Math.max(0, Number(draft.customDeliveryPkr) || 0)
        : afterDiscount === 0 || afterDiscount > 10000
          ? 0
          : 400;
  const grandTotal = afterDiscount + deliveryFee;

  if (y + 62 > pageH - 18) {
    doc.addPage();
    y = 20;
  } else {
    y += 8;
  }

  // Left Info Box
  const infoBoxW = 104;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, y, infoBoxW, 27, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(`Total Copies / Items: ${totalCopies}`, margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(51, 65, 85);
  const policyText = doc.splitTextToSize(
    'Standard delivery inside Pakistan is Rs. 400 for orders up to Rs. 10,000, and FREE above Rs. 10,000. Cash on Delivery (COD) is available inside Pakistan only. International orders require advance payment via WhatsApp.',
    infoBoxW - 8
  ) as string[];
  doc.text(policyText, margin + 4, y + 11.2);

  if (draft.notes && draft.notes.trim()) {
    const noteLines = doc.splitTextToSize(`Note: ${draft.notes.trim()}`, infoBoxW) as string[];
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.6);
    doc.setTextColor(100, 116, 139);
    doc.text(noteLines, margin, y + 33);
  }

  // Right Totals Box
  const sumX = pageW - margin - 68;
  let sy = y + 3;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal', sumX, sy);
  doc.setFont('courier', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formatPkr(subtotal), pageW - margin, sy, { align: 'right' });
  sy += 6.5;

  if (discountAmount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(4, 120, 87);
    doc.text(`Bulk Discount (${discountPct}%)`, sumX, sy);
    doc.setFont('courier', 'bold');
    doc.text(`-${formatPkr(discountAmount)}`, pageW - margin, sy, { align: 'right' });
    sy += 6.5;
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Delivery', sumX, sy);
  doc.setFont('courier', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(deliveryFee === 0 ? 'FREE / Rs. 0' : formatPkr(deliveryFee), pageW - margin, sy, {
    align: 'right',
  });
  sy += 6;

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(sumX - 2, sy, 70, 12, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('GRAND TOTAL', sumX + 2.5, sy + 7.6);
  doc.setTextColor(250, 204, 21);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11.5);
  doc.text(formatPkr(grandTotal), pageW - margin - 2.5, sy + 7.8, { align: 'right' });

  // Signature Footer
  const footerY = Math.max(y + 52, pageH - 32);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY, pageW - margin, footerY);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Thank you for your business!', margin, footerY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'For inquiries, bulk school lists & overseas dispatch: +92 341 2170973',
    margin,
    footerY + 13
  );

  // Signature line
  const sigX = pageW - margin - 52;
  doc.setDrawColor(148, 163, 184);
  doc.line(sigX, footerY + 10, pageW - margin, footerY + 10);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Mr. Waqas Ali', sigX + 26, footerY + 15, { align: 'center' });
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('PROPRIETOR · NAIMAL BOOK SHOP', sigX + 26, footerY + 19, { align: 'center' });

  if (options.autoPrint) {
    doc.autoPrint();
  }

  const safeRef = (draft.docNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '-');
  const filename = `Naimal-Book-Shop-${safeRef}.pdf`;
  return { doc, filename };
}

export async function generateInvoicePdf(
  draft: InvoiceDraft,
  options: GenerateInvoicePdfOptions = {}
): Promise<string> {
  const { doc, filename } = await buildInvoicePdfDoc(draft, options);
  doc.save(filename);
  return filename;
}

export async function generateInvoicePdfBlobUrl(
  draft: InvoiceDraft,
  options: GenerateInvoicePdfOptions = {}
): Promise<{ url: string; filename: string }> {
  const { doc, filename } = await buildInvoicePdfDoc(draft, options);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  return { url, filename };
}
