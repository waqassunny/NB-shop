import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Download,
  Eye,
  EyeOff,
  Flame,
  ImagePlus,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  PackageCheck,
  PanelTop,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Table2,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  ADMIN_ROLE_DEFINITIONS,
  canAccessSection,
  getDefaultSectionForRole,
} from '../data/adminRoles';
import { ALL_CATEGORIES } from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  AdminRole,
  AdminSidebarSection,
  BookOrder,
  OrderStatus,
  SalesLedgerEntry,
  StorePage,
} from '../types/books';
import { AdminCatalogManager } from './AdminCatalogManager';
import { AdminFlashSaleManager } from './AdminFlashSaleManager';
import { AdminHeaderNavManager } from './AdminHeaderNavManager';
import { AdminInvoicesManager } from './AdminInvoicesManager';
import { AdminPartnersManager } from './AdminPartnersManager';
import { AdminPromoManager } from './AdminPromoManager';
import { AdminSocialAndReviewsManager } from './AdminSocialAndReviewsManager';
import { AdminStorefrontPromosManager } from './AdminStorefrontPromosManager';
import { AdminTeamManager } from './AdminTeamManager';
import {
  type InvoiceDraft,
  InvoicePrintModal,
  invoiceDraftFromLedger,
  invoiceDraftFromOrder,
} from './InvoicePrintModal';

interface AdminDashboardViewProps {
  adminToken: string | null;
  adminUsername: string | null;
  adminRole?: AdminRole;
  adminDisplayName?: string | null;
  onAuthenticated: (
    token: string,
    username: string,
    role?: AdminRole,
    displayName?: string | null
  ) => void;
  onSignOutAdmin: () => void;
  onNavigatePage: (page: StorePage) => void;
  onOpenFulfillmentDesk: () => void;
}

interface AuthStatusResponse {
  configured: boolean;
  envManaged: boolean;
  defaultUsername: string;
  hasStaff?: boolean;
}

type SidebarSection = AdminSidebarSection;
type ViewGranularity = 'monthly' | 'yearly';
type TableFilter = 'all' | 'sale' | 'return';

interface UnifiedRecord {
  id: string;
  source: 'ledger' | 'firestore';
  date: string; // YYYY-MM-DD
  year: number;
  monthIndex: number; // 0-11
  type: 'sale' | 'return';
  orderRef: string;
  customerName: string;
  bookTitle: string;
  category: string;
  quantity: number;
  grossAmountPkr: number;
  costAmountPkr: number;
  netProfitPkr: number;
  channel: string;
  statusLabel: string;
  sortTs: number;
}

interface ChartBucket {
  key: string;
  label: string;
  sales: number;
  returns: number;
  cost: number;
  profit: number;
  count: number;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function getTimestampMillis(ts: unknown): number {
  if (!ts || typeof ts !== 'object') return Date.now();
  const maybe = ts as { toMillis?: () => number; seconds?: number };
  if (typeof maybe.toMillis === 'function') return maybe.toMillis();
  if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  return Date.now();
}

function formatDateYmd(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatCompactPkr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(0)}k`;
  return `${sign}Rs ${abs.toLocaleString()}`;
}

/** Converts series coordinates into a smooth SVG cubic bezier path + closed area path. */
function buildSmoothSplinePaths(
  points: { x: number; y: number }[],
  baselineY: number
): { linePath: string; areaPath: string } {
  if (points.length === 0) return { linePath: '', areaPath: '' };
  if (points.length === 1) {
    const p = points[0];
    return {
      linePath: `M ${p.x} ${p.y}`,
      areaPath: `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    };
  }

  let line = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    line += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(
      2
    )}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const last = points[points.length - 1];
  const first = points[0];
  const area = `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(
    2
  )} ${baselineY.toFixed(2)} Z`;

  return { linePath: line, areaPath: area };
}

export function AdminDashboardView({
  adminToken,
  adminUsername,
  adminRole = 'owner',
  adminDisplayName = null,
  onAuthenticated,
  onSignOutAdmin,
  onNavigatePage,
  onOpenFulfillmentDesk,
}: AdminDashboardViewProps) {
  const {
    user,
    isAdmin: isGoogleAdmin,
    adminOrders,
    adminQuotes,
    pendingOrdersCount,
    signInWithGoogle,
  } = useFirebase();

  const roleDef = ADMIN_ROLE_DEFINITIONS[adminRole] ?? ADMIN_ROLE_DEFINITIONS.sales;
  const isOwnerRole = adminRole === 'owner';
  const canViewLedger = canAccessSection(adminRole, 'ledger') || canAccessSection(adminRole, 'analytics');
  const canViewOrders = canAccessSection(adminRole, 'orders');
  const canManageTeam = canAccessSection(adminRole, 'team');

  // Auth Gate state
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [loginUsername, setLoginUsername] = useState('naimalenterprices2026@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard navigation & filters
  const [activeSection, setActiveSection] = useState<SidebarSection>(() =>
    getDefaultSectionForRole(adminRole)
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [ledgerEntries, setLedgerEntries] = useState<SalesLedgerEntry[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<{
    draft: InvoiceDraft;
    autoPrint: boolean;
  } | null>(null);

  const [granularity, setGranularity] = useState<ViewGranularity>('monthly');
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [channelFilter, setChannelFilter] = useState<string>('All');
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [hoveredBucketKey, setHoveredBucketKey] = useState<string | null>(null);
  const [hoveredBarKey, setHoveredBarKey] = useState<string | null>(null);
  const [showSeries, setShowSeries] = useState({
    sales: true,
    profit: true,
    returns: true,
  });
  const [firestoreMarginPct, setFirestoreMarginPct] = useState<number>(28);

  // Add Entry Modal state
  const [showAddForm, setShowAddForm] = useState(false);
  const [entryDate, setEntryDate] = useState(() => formatDateYmd(Date.now()));
  const [entryType, setEntryType] = useState<'sale' | 'return'>('sale');
  const [entryRef, setEntryRef] = useState('');
  const [entryCustomer, setEntryCustomer] = useState('');
  const [entryBookTitle, setEntryBookTitle] = useState('');
  const [entryCategory, setEntryCategory] = useState<string>(ALL_CATEGORIES[4]);
  const [entryQty, setEntryQty] = useState('1');
  const [entryGross, setEntryGross] = useState('');
  const [entryCost, setEntryCost] = useState('');
  const [entryChannel, setEntryChannel] = useState<
    'Online Store' | 'School Bulk' | 'North Karachi Walk-in'
  >('Online Store');
  const [entryNotes, setEntryNotes] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);
  const [clearingLedger, setClearingLedger] = useState(false);
  const [confirmClearMode, setConfirmClearMode] = useState<'seed' | 'all' | null>(null);

  const fetchAuthStatus = useCallback(async () => {
    setCheckingStatus(true);
    try {
      const res = await fetch('/api/admin/auth/status');
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
      if (data.defaultUsername) {
        setLoginUsername((prev) => prev || data.defaultUsername);
      }
    } catch {
      setAuthError('Unable to reach server authentication status.');
    } finally {
      setCheckingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (!adminToken) {
      void fetchAuthStatus();
    }
  }, [adminToken, fetchAuthStatus]);

  useEffect(() => {
    if (!canAccessSection(adminRole, activeSection)) {
      setActiveSection(getDefaultSectionForRole(adminRole));
    }
  }, [adminRole, activeSection]);

  const fetchLedger = useCallback(async () => {
    if (!adminToken || !canViewLedger) return;
    setLoadingLedger(true);
    setLedgerError(null);
    try {
      const res = await fetch('/api/admin/ledger', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { entries?: SalesLedgerEntry[]; error?: string };
      if (res.status === 401) {
        onSignOutAdmin();
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load sales ledger.');
      }
      setLedgerEntries(data.entries ?? []);
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to load ledger data.');
    } finally {
      setLoadingLedger(false);
    }
  }, [adminToken, canViewLedger, onSignOutAdmin]);

  useEffect(() => {
    if (adminToken && canViewLedger) {
      void fetchLedger();
    } else {
      setLedgerEntries([]);
    }
  }, [adminToken, canViewLedger, fetchLedger]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const isFirstTimeSetup = Boolean(authStatus && !authStatus.configured && !authStatus.envManaged);
    if (isFirstTimeSetup) {
      if (loginPassword.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isFirstTimeSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        username?: string;
        role?: AdminRole;
        displayName?: string;
        error?: string;
      };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Authentication failed.');
      }
      const resolvedRole: AdminRole = data.role ?? 'owner';
      setLoginPassword('');
      setConfirmPassword('');
      setActiveSection(getDefaultSectionForRole(resolvedRole));
      onAuthenticated(
        data.token,
        data.username || loginUsername.trim(),
        resolvedRole,
        data.displayName || null
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAddLedgerEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingEntry(true);
    setLedgerError(null);
    try {
      const grossNum = Number(entryGross);
      const costNum =
        entryCost.trim() === ''
          ? Math.round(grossNum * (1 - firestoreMarginPct / 100))
          : Number(entryCost);

      const res = await fetch('/api/admin/ledger', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          date: entryDate,
          type: entryType,
          orderRef: entryRef.trim(),
          customerName: entryCustomer.trim(),
          bookTitle: entryBookTitle.trim(),
          category: entryCategory,
          quantity: Number(entryQty) || 1,
          grossAmountPkr: grossNum,
          costAmountPkr: costNum,
          channel: entryChannel,
          notes: entryNotes.trim(),
        }),
      });
      const data = (await res.json()) as { entry?: SalesLedgerEntry; error?: string };
      if (res.status === 401) {
        onSignOutAdmin();
        return;
      }
      if (!res.ok || !data.entry) {
        throw new Error(data.error || 'Failed to save transaction.');
      }
      setLedgerEntries((prev) => [data.entry!, ...prev]);
      setEntryRef('');
      setEntryCustomer('');
      setEntryBookTitle('');
      setEntryQty('1');
      setEntryGross('');
      setEntryCost('');
      setEntryNotes('');
      setShowAddForm(false);
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleSeedSample = async () => {
    if (!adminToken) return;
    setSeedingSample(true);
    setLedgerError(null);
    try {
      const res = await fetch('/api/admin/ledger/seed-baseline', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { entries?: SalesLedgerEntry[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to populate sample ledger.');
      if (data.entries) {
        setLedgerEntries(data.entries);
      }
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to populate sample ledger.');
    } finally {
      setSeedingSample(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/ledger/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setLedgerEntries((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      setLedgerError('Unable to delete ledger item.');
    }
  };

  const sampleLedgerCount = useMemo(
    () => ledgerEntries.filter((e) => e.id.startsWith('led_seed_')).length,
    [ledgerEntries]
  );

  const handleClearLedger = async (mode: 'seed' | 'all') => {
    if (!adminToken) return;
    setClearingLedger(true);
    setLedgerError(null);
    try {
      const endpoint = mode === 'seed' ? '/api/admin/ledger/seed/clear' : '/api/admin/ledger/all/clear';
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { entries?: SalesLedgerEntry[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to clear ledger entries.');
      }
      setLedgerEntries(data.entries ?? []);
      setConfirmClearMode(null);
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to clear ledger entries.');
    } finally {
      setClearingLedger(false);
    }
  };

  const handleInlineOrderStatus = async (orderId: string, status: OrderStatus) => {
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Merge Ledger entries + live Firestore orders
  const unifiedRecords = useMemo<UnifiedRecord[]>(() => {
    const ledgerRows: UnifiedRecord[] = ledgerEntries.map((item) => {
      const [yStr, mStr] = item.date.split('-');
      const year = Number(yStr) || currentYear;
      const monthIndex = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
      const profit =
        item.type === 'sale'
          ? item.grossAmountPkr - item.costAmountPkr
          : -(item.grossAmountPkr - item.costAmountPkr);

      return {
        id: item.id,
        source: 'ledger',
        date: item.date,
        year,
        monthIndex,
        type: item.type,
        orderRef: item.orderRef,
        customerName: item.customerName,
        bookTitle: item.bookTitle,
        category: item.category,
        quantity: item.quantity,
        grossAmountPkr: item.grossAmountPkr,
        costAmountPkr: item.costAmountPkr,
        netProfitPkr: profit,
        channel: item.channel,
        statusLabel: item.type === 'sale' ? 'Completed Sale' : 'Book Return',
        sortTs: item.createdAtMs || new Date(item.date).getTime(),
      };
    });

    const costRatio = Math.max(0, Math.min(1, 1 - firestoreMarginPct / 100));
    const firestoreRows: UnifiedRecord[] = adminOrders.map((order: BookOrder) => {
      const ts = getTimestampMillis(order.createdAt);
      const d = new Date(ts);
      const dateStr = formatDateYmd(ts);
      const isReturn = order.status === 'returned';
      const qtySum = order.items.reduce((acc, i) => acc + i.quantity, 0);
      const estimatedCost = Math.round(order.totalAmount * costRatio);
      const netProfit = isReturn
        ? -(order.totalAmount - estimatedCost)
        : order.totalAmount - estimatedCost;
      const titlesSummary =
        order.items.length === 1
          ? order.items[0].title
          : `${order.items[0]?.title || 'Storefront Order'} (+${order.items.length - 1} more)`;

      return {
        id: `fs_${order.orderId}`,
        source: 'firestore',
        date: dateStr,
        year: d.getFullYear(),
        monthIndex: d.getMonth(),
        type: isReturn ? 'return' : 'sale',
        orderRef: order.orderId,
        customerName: order.organizationName || order.customerName,
        bookTitle: titlesSummary,
        category:
          order.paymentMethod === 'institutional_invoice'
            ? 'School & Institutional Orders'
            : 'Online Storefront Orders',
        quantity: qtySum,
        grossAmountPkr: order.totalAmount,
        costAmountPkr: estimatedCost,
        netProfitPkr: netProfit,
        channel: 'Online Store',
        statusLabel: `Order: ${order.status}`,
        sortTs: ts,
      };
    });

    return [...ledgerRows, ...firestoreRows].sort((a, b) => {
      const dCmp = b.date.localeCompare(a.date);
      return dCmp !== 0 ? dCmp : b.sortTs - a.sortTs;
    });
  }, [ledgerEntries, adminOrders, currentYear, firestoreMarginPct]);

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear, currentYear - 1]);
    unifiedRecords.forEach((r) => set.add(r.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [unifiedRecords, currentYear]);

  const filteredByScope = useMemo(() => {
    return unifiedRecords.filter((rec) => {
      if (channelFilter !== 'All' && rec.channel !== channelFilter) return false;
      if (granularity === 'monthly' && rec.year !== selectedYear) return false;
      return true;
    });
  }, [unifiedRecords, channelFilter, granularity, selectedYear]);

  const kpis = useMemo(() => {
    let grossSales = 0;
    let totalReturns = 0;
    let totalCost = 0;
    let netProfit = 0;
    let saleCount = 0;
    let returnCount = 0;
    let totalUnitsSold = 0;

    for (const r of filteredByScope) {
      if (r.type === 'sale') {
        grossSales += r.grossAmountPkr;
        totalCost += r.costAmountPkr;
        saleCount += 1;
        totalUnitsSold += r.quantity;
      } else {
        totalReturns += r.grossAmountPkr;
        totalCost -= r.costAmountPkr;
        returnCount += 1;
      }
      netProfit += r.netProfitPkr;
    }

    const netRevenue = Math.max(0, grossSales - totalReturns);
    const profitMarginPct = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;
    const returnRatePct = grossSales > 0 ? (totalReturns / grossSales) * 100 : 0;
    const latestRecord = filteredByScope[0] ?? unifiedRecords[0] ?? null;

    return {
      grossSales,
      totalReturns,
      netRevenue,
      totalCost,
      netProfit,
      saleCount,
      returnCount,
      totalUnitsSold,
      profitMarginPct,
      returnRatePct,
      latestRecord,
    };
  }, [filteredByScope, unifiedRecords]);

  // Buckets for both charts
  const chartBuckets = useMemo<ChartBucket[]>(() => {
    if (granularity === 'monthly') {
      const buckets: ChartBucket[] = MONTH_NAMES.map((name, idx) => ({
        key: `${selectedYear}-${idx}`,
        label: name,
        sales: 0,
        returns: 0,
        cost: 0,
        profit: 0,
        count: 0,
      }));

      for (const r of filteredByScope) {
        const b = buckets[r.monthIndex];
        if (!b) continue;
        if (r.type === 'sale') {
          b.sales += r.grossAmountPkr;
          b.cost += r.costAmountPkr;
        } else {
          b.returns += r.grossAmountPkr;
          b.cost -= r.costAmountPkr;
        }
        b.profit += r.netProfitPkr;
        b.count += 1;
      }
      return buckets;
    }

    const yearsAsc = [...availableYears].sort((a, b) => a - b);
    const map = new Map<number, ChartBucket>();
    yearsAsc.forEach((y) => {
      map.set(y, {
        key: String(y),
        label: String(y),
        sales: 0,
        returns: 0,
        cost: 0,
        profit: 0,
        count: 0,
      });
    });

    for (const r of filteredByScope) {
      const b = map.get(r.year);
      if (!b) continue;
      if (r.type === 'sale') {
        b.sales += r.grossAmountPkr;
        b.cost += r.costAmountPkr;
      } else {
        b.returns += r.grossAmountPkr;
        b.cost -= r.costAmountPkr;
      }
      b.profit += r.netProfitPkr;
      b.count += 1;
    }

    return Array.from(map.values());
  }, [granularity, selectedYear, filteredByScope, availableYears]);

  // Left Gradient Bar Card shows last 9 active/monthly periods cleanly (Muse style white pill bars!)
  const pillBarBuckets = useMemo(() => {
    if (granularity === 'yearly') return chartBuckets;
    return chartBuckets.slice(-9);
  }, [chartBuckets, granularity]);

  const maxPillValue = useMemo(() => {
    let max = 10000;
    for (const b of pillBarBuckets) {
      max = Math.max(max, b.profit, b.sales);
    }
    return Math.ceil(max / 10000) * 10000;
  }, [pillBarBuckets]);

  const maxSplineValue = useMemo(() => {
    let max = 10000;
    for (const b of chartBuckets) {
      if (showSeries.sales) max = Math.max(max, b.sales);
      if (showSeries.profit) max = Math.max(max, b.profit);
      if (showSeries.returns) max = Math.max(max, b.returns);
    }
    return Math.ceil(max / 20000) * 20000;
  }, [chartBuckets, showSeries]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { sales: number; returns: number; profit: number; units: number }
    >();
    for (const r of filteredByScope) {
      const curr = map.get(r.category) ?? { sales: 0, returns: 0, profit: 0, units: 0 };
      if (r.type === 'sale') {
        curr.sales += r.grossAmountPkr;
        curr.units += r.quantity;
      } else {
        curr.returns += r.grossAmountPkr;
      }
      curr.profit += r.netProfitPkr;
      map.set(r.category, curr);
    }
    const maxSales = Math.max(1, ...Array.from(map.values()).map((v) => v.sales));
    return Array.from(map.entries())
      .map(([category, stats]) => ({
        category,
        ...stats,
        sharePct: Math.max(12, Math.round((stats.sales / maxSales) * 100)),
        marginPct: stats.sales > 0 ? Math.round((stats.profit / stats.sales) * 100) : 0,
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 6);
  }, [filteredByScope]);

  const tableRows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return filteredByScope.filter((r) => {
      if (tableFilter !== 'all' && r.type !== tableFilter) return false;
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.bookTitle.toLowerCase().includes(q) ||
        r.orderRef.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.channel.toLowerCase().includes(q)
      );
    });
  }, [filteredByScope, tableFilter, globalSearch]);

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Type',
      'Reference',
      'Customer/School',
      'Book/Description',
      'Category',
      'Channel',
      'Quantity',
      'Gross PKR',
      'Cost PKR',
      'Net Profit PKR',
      'Status',
    ];
    const escapeCsv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = tableRows.map((r) =>
      [
        r.date,
        r.type.toUpperCase(),
        r.orderRef,
        r.customerName,
        r.bookTitle,
        r.category,
        r.channel,
        r.quantity,
        r.grossAmountPkr,
        r.costAmountPkr,
        r.netProfitPkr,
        r.statusLabel,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naimal-book-shop-${granularity}-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // RENDER 1: Clean Muse-Style Admin Login / First-Time Password Setup Gate
  if (!adminToken) {
    const isSetupMode = Boolean(authStatus && !authStatus.configured && !authStatus.envManaged);

    return (
      <section className="min-h-[82vh] bg-gradient-to-br from-[#eef3ff] via-[#f5f7fc] to-[#e9e8ff] py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-sm border border-white rounded-3xl shadow-[0_20px_50px_-15px_rgba(37,99,235,0.2)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#1890ff] via-[#2563eb] to-[#6366f1] text-white px-7 py-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/aistudio/NE_Logo_e93a059e.webp"
                  alt="Naimal Book Shop"
                  width={48}
                  height={48}
                  decoding="async"
                  className="w-12 h-12 rounded-2xl bg-white p-1 object-contain shadow-md"
                />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                    Naimal Book Shop · Mr. Waqas Ali
                  </p>
                  <h1 className="font-display text-xl font-bold text-white">
                    {isSetupMode ? 'Create Owner Password' : 'Owner & Staff Sign In'}
                  </h1>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="p-7 space-y-4">
            {checkingStatus ? (
              <p className="text-sm text-slate-500 text-center py-8">
                Checking admin security status...
              </p>
            ) : (
              <>
                {isSetupMode ? (
                  <div className="bg-blue-50/90 border border-blue-200/80 text-slate-700 text-xs rounded-2xl p-4 leading-relaxed">
                    <strong className="text-blue-700">First-Time Owner Setup:</strong> Choose your
                    owner username and password. Once signed in, you can add separate logins for
                    your Finance, Procurement, and Sales team inside <strong>Team &amp; Access</strong>.
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200/80 text-slate-600 text-[11px] rounded-2xl px-3.5 py-2.5 leading-relaxed">
                    Sign in with your <strong>Owner</strong> login or your assigned{' '}
                    <strong>Finance / Procurement / Sales</strong> staff credentials.
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl px-4 py-3 font-medium"
                  >
                    {authError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-login-username"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Admin Username or Email
                  </label>
                  <input
                    id="admin-login-username"
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="naimalenterprices2026@gmail.com"
                    className="w-full min-h-[44px] px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {isSetupMode ? 'Choose Admin Password (min 6 chars)' : 'Admin Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full min-h-[44px] pl-4 pr-11 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isSetupMode && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[44px] px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1890ff] focus:bg-white transition-colors"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-5 min-h-[46px] bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] disabled:opacity-60 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
                >
                  {authSubmitting
                    ? 'Signing in...'
                    : isSetupMode
                      ? 'Save Password & Enter Dashboard'
                      : 'Sign In to Dashboard'}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigatePage('home')}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Bookstore</span>
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    );
  }

  // Smooth Spline Geometry for Sales Overview Card
  const spW = 640;
  const spH = 230;
  const spPadL = 54;
  const spPadR = 18;
  const spPadT = 18;
  const spPadB = 30;
  const spPlotW = spW - spPadL - spPadR;
  const spPlotH = spH - spPadT - spPadB;
  const spBaselineY = spPadT + spPlotH;
  const spStepX =
    chartBuckets.length > 1 ? spPlotW / (chartBuckets.length - 1) : spPlotW / 2;

  const salesPoints = chartBuckets.map((b, i) => ({
    x: chartBuckets.length === 1 ? spPadL + spPlotW / 2 : spPadL + i * spStepX,
    y: spBaselineY - (b.sales / maxSplineValue) * spPlotH,
  }));
  const profitPoints = chartBuckets.map((b, i) => ({
    x: chartBuckets.length === 1 ? spPadL + spPlotW / 2 : spPadL + i * spStepX,
    y: spBaselineY - (Math.max(0, b.profit) / maxSplineValue) * spPlotH,
  }));
  const returnPoints = chartBuckets.map((b, i) => ({
    x: chartBuckets.length === 1 ? spPadL + spPlotW / 2 : spPadL + i * spStepX,
    y: spBaselineY - (b.returns / maxSplineValue) * spPlotH,
  }));

  const salesPaths = buildSmoothSplinePaths(salesPoints, spBaselineY);
  const profitPaths = buildSmoothSplinePaths(profitPoints, spBaselineY);
  const returnPaths = buildSmoothSplinePaths(returnPoints, spBaselineY);

  const hoveredSplineIdx = hoveredBucketKey
    ? chartBuckets.findIndex((b) => b.key === hoveredBucketKey)
    : -1;
  const hoveredSplineBucket = hoveredSplineIdx >= 0 ? chartBuckets[hoveredSplineIdx] : null;
  const hoveredPillBucket = hoveredBarKey
    ? pillBarBuckets.find((b) => b.key === hoveredBarKey) || null
    : null;

  const allSidebarItems: {
    id: SidebarSection;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ledger', label: 'Sales & Profit', icon: Table2 },
    {
      id: 'orders',
      label: 'Live Orders',
      icon: ShoppingBag,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    { id: 'invoices', label: 'Invoices & Print', icon: Printer },
    { id: 'analytics', label: 'Monthly / Yearly', icon: Layers },
    { id: 'catalog', label: 'Books & Prices', icon: ImagePlus },
    { id: 'offers', label: 'Offers Popup', icon: Megaphone },
    { id: 'flash_sale', label: 'Flash Sale Timer', icon: Flame },
    { id: 'storefront_promos', label: 'Marquee & Bundles', icon: Layers },
    { id: 'header_nav', label: 'Header & Levels', icon: PanelTop },
    { id: 'social_reviews', label: 'Social & Reviews', icon: Share2 },
    { id: 'partners', label: 'Partners & Logos', icon: Building2 },
    { id: 'team', label: 'Team & Access', icon: Users },
  ];

  const sidebarItems = allSidebarItems.filter((item) => canAccessSection(adminRole, item.id));

  return (
    <div className="min-h-screen bg-[#f5f7fc] text-slate-900 py-5 px-3 sm:px-6 lg:px-8">
      <div className="max-w-[1400px] mx-auto flex gap-6 items-start">
        {/* Left Muse-Style Floating Sidebar (Desktop) */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-28 bg-transparent space-y-6">
          {/* Brand Block */}
          <div className="flex items-center gap-3 px-3 pt-1">
            <img
              src="/assets/aistudio/NE_Logo_e93a059e.webp"
              alt="Naimal Book Shop"
              width={36}
              height={36}
              decoding="async"
              className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain shadow-sm border border-slate-200/80"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                {adminDisplayName || 'Naimal Dashboard'}
              </p>
              <span
                className={`mt-0.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleDef.badgeClass}`}
              >
                {roleDef.shortLabel}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-200/80" />

          {/* Navigation Menu */}
          <nav aria-label="Admin Dashboard Sections" className="space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-slate-900 font-bold shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)]'
                      : 'text-slate-600 font-medium hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isActive
                          ? 'bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white shadow-md shadow-blue-500/30'
                          : 'bg-white text-slate-500 shadow-xs border border-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Account & Shop Section */}
          <div className="space-y-1.5 pt-2">
            <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Account &amp; Store
            </p>
            {canViewOrders && (
              <button
                type="button"
                onClick={onOpenFulfillmentDesk}
                className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-white/70 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-white text-slate-500 shadow-xs border border-slate-100 flex items-center justify-center">
                  <PackageCheck className="w-4 h-4" />
                </span>
                <span>Fulfillment Popup</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigatePage('home')}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-white/70 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-white text-slate-500 shadow-xs border border-slate-100 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </span>
              <span>View Book Storefront</span>
            </button>

            <button
              type="button"
              onClick={onSignOutAdmin}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-white text-rose-500 shadow-xs border border-rose-100 flex items-center justify-center">
                <LogOut className="w-4 h-4" />
              </span>
              <span>Sign Out</span>
            </button>
          </div>

          {/* Muse-Style Vibrant Blue Bottom Action Card (Owner & Finance only) */}
          {canViewLedger && (
            <div className="rounded-2xl bg-gradient-to-br from-[#1890ff] via-[#2563eb] to-[#4f46e5] text-white p-4 shadow-[0_14px_30px_-10px_rgba(37,99,235,0.45)] space-y-3">
              <div className="w-9 h-9 rounded-xl bg-white text-[#1890ff] flex items-center justify-center shadow-sm">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-snug">Record Daily Entry</p>
                <p className="text-[11px] text-blue-100 mt-0.5 leading-relaxed">
                  Log walk-in sales, school bulk invoices, or book returns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-blue-50 text-slate-900 text-xs font-bold tracking-wide shadow-xs transition-colors cursor-pointer"
              >
                ADD SALE / RETURN
              </button>
            </div>
          )}
        </aside>

        {/* Main Content Workspace */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Top Muse Header Row (Breadcrumb + Search + Period Switcher + Actions) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen((p) => !p)}
                aria-label="Toggle dashboard sidebar"
                className="lg:hidden p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 shadow-xs cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div>
                <p className="text-xs text-slate-400 font-medium">
                  Pages <span className="mx-1">/</span>{' '}
                  <span className="text-slate-700 font-semibold capitalize">
                    {activeSection === 'overview'
                      ? 'Dashboard'
                      : activeSection === 'ledger'
                        ? 'Sales & Profit'
                        : activeSection === 'orders'
                          ? 'Live Orders'
                          : activeSection === 'invoices'
                            ? 'Invoices & Print'
                            : activeSection === 'catalog'
                              ? 'Books & Prices'
                              : activeSection === 'offers'
                                ? 'Offers & Deals Popup'
                                : activeSection === 'flash_sale'
                                  ? 'Flash Sale Timer'
                                  : activeSection === 'storefront_promos'
                                    ? 'Marquee & Bundles'
                                    : activeSection === 'header_nav'
                                      ? 'Header & Levels'
                                      : activeSection === 'social_reviews'
                                        ? 'Social, Reviews & Newsletter'
                                        : activeSection === 'partners'
                                          ? 'Partners & Client Logos'
                                          : activeSection === 'team'
                                            ? 'Team & Department Access'
                                            : 'Monthly & Yearly'}
                  </span>
                </p>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Naimal Book Shop Executive Dashboard
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Type Here Search Input (Muse Style) */}
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Type here..."
                  aria-label="Search dashboard records"
                  className="w-44 sm:w-56 pl-8 pr-3 py-2 text-xs bg-white border border-slate-200/90 rounded-xl text-slate-800 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1890ff]"
                />
              </div>

              {/* Monthly / Yearly Toggle (Owner & Finance only) */}
              {canViewLedger && (
                <>
                  <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-xl p-1 shadow-xs text-xs">
                    <button
                      type="button"
                      onClick={() => setGranularity('monthly')}
                      className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                        granularity === 'monthly'
                          ? 'bg-[#1890ff] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setGranularity('yearly')}
                      className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                        granularity === 'yearly'
                          ? 'bg-[#1890ff] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Yearly
                    </button>
                  </div>

                  {granularity === 'monthly' && (
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      aria-label="Select year"
                      className="px-3 py-2 text-xs font-bold bg-white border border-slate-200/90 rounded-xl text-slate-800 shadow-xs cursor-pointer"
                    >
                      {availableYears.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1890ff] to-[#2563eb] hover:from-[#096dd9] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-500/25 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Record Sale / Return</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    title="Export CSV"
                    aria-label="Export CSV"
                    className="p-2 rounded-xl bg-white border border-slate-200/90 text-slate-600 hover:text-blue-600 shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </>
              )}

              {canViewOrders && (
                <button
                  type="button"
                  onClick={() => setActiveSection('orders')}
                  title="Live Orders Notification"
                  aria-label="Live Orders"
                  className="relative p-2 rounded-xl bg-white border border-slate-200/90 text-slate-600 hover:text-blue-600 shadow-xs cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {pendingOrdersCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {pendingOrdersCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Mobile Sidebar Drawer */}
          {mobileSidebarOpen && (
            <div className="lg:hidden bg-white rounded-2xl border border-slate-200 p-3 shadow-lg space-y-1.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                        active ? 'bg-[#1890ff] text-white' : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-slate-600 truncate">{adminDisplayName || adminUsername}</span>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleDef.badgeClass}`}
                  >
                    {roleDef.shortLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSignOutAdmin}
                  className="text-rose-600 font-bold cursor-pointer shrink-0"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* Sync Google Admin Notice (only roles that access live orders) */}
          {canViewOrders && (!user || !isGoogleAdmin) && (
            <div className="bg-white border border-blue-100 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
              <p className="text-slate-600">
                <strong className="text-slate-900">Sync Live Storefront Orders:</strong> Sign in with
                Google (<span className="font-mono">naimalenterprices2026@gmail.com</span>) so
                customer checkout orders appear automatically in your graphs and timeline.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-[#1890ff] text-blue-700 hover:text-white font-bold transition-colors cursor-pointer"
              >
                Sync Google Orders
              </button>
            </div>
          )}

          {/* One-Click Remove Sample / Dummy Data Notice (Owner only) */}
          {isOwnerRole && sampleLedgerCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
              <p className="text-amber-950">
                <strong>Sample Demo Data Active:</strong> {sampleLedgerCount} dummy sales entries
                are currently showing in your dashboard totals and invoices.
              </p>
              {confirmClearMode === 'seed' ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={clearingLedger}
                    onClick={() => void handleClearLedger('seed')}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {clearingLedger ? 'Removing...' : 'Yes, Remove All Dummy Rows'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearMode(null)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-950 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearMode('seed')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Dummy List</span>
                </button>
              )}
            </div>
          )}

          {ledgerError && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl px-4 py-3"
            >
              {ledgerError}
            </div>
          )}

          {/* Empty State Helper Card */}
          {canViewLedger &&
            activeSection !== 'catalog' &&
            activeSection !== 'offers' &&
            activeSection !== 'flash_sale' &&
            activeSection !== 'storefront_promos' &&
            activeSection !== 'header_nav' &&
            activeSection !== 'social_reviews' &&
            activeSection !== 'partners' &&
            activeSection !== 'invoices' &&
            activeSection !== 'team' &&
            unifiedRecords.length === 0 &&
            !loadingLedger && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.07)] border border-slate-100">
              <BarChart3 className="w-10 h-10 text-[#1890ff] mx-auto" />
              <div className="max-w-lg mx-auto">
                <h2 className="text-lg font-bold text-slate-900">
                  No Transactions Recorded Yet
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add your first book sale or return, or load a 12-month sample shop history to
                  preview every chart, margin bar, and timeline item.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1890ff] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Entry</span>
                </button>
                <button
                  type="button"
                  onClick={handleSeedSample}
                  disabled={seedingSample}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>{seedingSample ? 'Loading...' : 'Load Sample 12-Month History'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ROW 1: 4 Muse-Style KPI Cards (Owner & Finance only) */}
          {canViewLedger &&
            activeSection !== 'catalog' &&
            activeSection !== 'offers' &&
            activeSection !== 'flash_sale' &&
            activeSection !== 'storefront_promos' &&
            activeSection !== 'header_nav' &&
            activeSection !== 'social_reviews' &&
            activeSection !== 'partners' &&
            activeSection !== 'team' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">
                  {granularity === 'monthly' ? `${selectedYear} Sales` : 'All-Time Sales'}
                </p>
                <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                    Rs. {kpis.grossSales.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-emerald-500">
                    +{kpis.saleCount} sales
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">Net Profit</p>
                <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span
                    className={`font-mono text-xl sm:text-2xl font-bold tabular-nums ${
                      kpis.netProfit >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    Rs. {kpis.netProfit.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-emerald-500">
                    {kpis.profitMarginPct.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">Returns &amp; Refunds</p>
                <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                    Rs. {kpis.totalReturns.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-rose-500">
                    -{kpis.returnRatePct.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-400">Latest Transaction</p>
                {kpis.latestRecord ? (
                  <>
                    <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                      <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
                        {kpis.latestRecord.type === 'return' ? '-' : ''}Rs.{' '}
                        {kpis.latestRecord.grossAmountPkr.toLocaleString()}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          kpis.latestRecord.type === 'return'
                            ? 'text-rose-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {kpis.latestRecord.type === 'return' ? 'Return' : 'Sale'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {kpis.latestRecord.customerName} · {kpis.latestRecord.date}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm font-bold text-slate-400">No activity yet</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1890ff] to-[#2563eb] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>
          </div>
          )}

          {/* SECTION VIEWS */}
          {(activeSection === 'overview' || activeSection === 'analytics') && (
            <>
              {/* ROW 2: Muse Dual Chart Row (Left Gradient White-Pill Bar Card + Right Smooth Spline Area Chart) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Left Card (5 cols): Blue-Violet Gradient Bar Card + 4 Summary Metrics */}
                <div className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-col justify-between gap-4">
                  {/* Gradient Chart Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0061ff] via-[#2563eb] to-[#7c3aed] p-4 text-white shadow-[0_14px_30px_-10px_rgba(37,99,235,0.48)]">
                    <div className="flex items-center justify-between text-[11px] text-blue-100 mb-2">
                      <span className="font-semibold">
                        {hoveredPillBucket
                          ? `${hoveredPillBucket.label}: Profit Rs. ${hoveredPillBucket.profit.toLocaleString()}`
                          : 'Monthly Net Profit Bars'}
                      </span>
                      <span className="font-mono font-bold text-white">
                        {granularity === 'monthly' ? selectedYear : 'All Years'}
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 380 175"
                      className="w-full h-44 select-none"
                      role="img"
                      aria-label="Net profit pill bar chart"
                    >
                      {[0, 0.33, 0.66, 1].map((ratio) => {
                        const y = 16 + (1 - ratio) * 126;
                        return (
                          <g key={ratio}>
                            <line
                              x1="44"
                              y1={y}
                              x2="372"
                              y2={y}
                              stroke="rgba(255,255,255,0.22)"
                              strokeDasharray="3 3"
                              strokeWidth="1"
                            />
                            <text
                              x="38"
                              y={y + 3}
                              textAnchor="end"
                              fontSize="9"
                              fill="rgba(255,255,255,0.8)"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {formatCompactPkr(Math.round(maxPillValue * ratio)).replace('Rs ', '')}
                            </text>
                          </g>
                        );
                      })}

                      {pillBarBuckets.map((b, idx) => {
                        const slotW = 322 / Math.max(1, pillBarBuckets.length);
                        const cx = 48 + idx * slotW + slotW / 2;
                        const val = Math.max(0, b.profit);
                        const barH = val > 0 ? Math.max(10, (val / maxPillValue) * 126) : 6;
                        const barW = Math.min(13, slotW * 0.44);
                        const y = 142 - barH;
                        const isHovered = hoveredBarKey === b.key;

                        return (
                          <g
                            key={b.key}
                            onMouseEnter={() => setHoveredBarKey(b.key)}
                            onMouseLeave={() => setHoveredBarKey(null)}
                            className="cursor-pointer"
                          >
                            <rect
                              x={cx - barW / 2}
                              y={y}
                              width={barW}
                              height={barH}
                              rx={barW / 2}
                              fill={isHovered ? '#fde047' : '#ffffff'}
                              opacity={isHovered || !hoveredBarKey ? 0.96 : 0.72}
                            />
                            <text
                              x={cx}
                              y={162}
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight="600"
                              fill="rgba(255,255,255,0.9)"
                            >
                              {b.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Lower Muse Text + 4 Mini Numbers */}
                  <div className="space-y-3 px-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                          Profit &amp; Margin Pulse
                        </h2>
                        <span className="text-xs font-bold text-emerald-500">
                          +{kpis.profitMarginPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Net profit calculated after wholesale book cost and customer returns.
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1 border-t border-slate-100">
                      <div>
                        <p className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                          {formatCompactPkr(kpis.grossSales).replace('Rs ', '')}
                        </p>
                        <p className="text-[11px] font-medium text-slate-400">Sales</p>
                      </div>
                      <div>
                        <p className="font-mono text-sm sm:text-base font-bold text-rose-600 tabular-nums">
                          {formatCompactPkr(kpis.totalReturns).replace('Rs ', '')}
                        </p>
                        <p className="text-[11px] font-medium text-slate-400">Returns</p>
                      </div>
                      <div>
                        <p className="font-mono text-sm sm:text-base font-bold text-emerald-600 tabular-nums">
                          {formatCompactPkr(kpis.netProfit).replace('Rs ', '')}
                        </p>
                        <p className="text-[11px] font-medium text-slate-400">Profit</p>
                      </div>
                      <div>
                        <p className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                          {kpis.totalUnitsSold.toLocaleString()}
                        </p>
                        <p className="text-[11px] font-medium text-slate-400">Books</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Card (7 cols): Smooth Multi-Line Spline Overview (Sales vs Profit vs Returns) */}
                <div className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {granularity === 'monthly'
                          ? `Sales, Profit & Returns Overview (${selectedYear})`
                          : 'Yearly Sales, Profit & Returns Overview'}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Net margin{' '}
                        <span className="font-bold text-emerald-500">
                          {kpis.profitMarginPct.toFixed(1)}%
                        </span>{' '}
                        across {chartBuckets.reduce((a, b) => a + b.count, 0)} entries
                      </p>
                    </div>

                    {/* Interactive Series Legend Toggles */}
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowSeries((s) => ({ ...s, sales: !s.sales }))}
                        className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                          showSeries.sales ? 'text-slate-800' : 'text-slate-300 line-through'
                        }`}
                      >
                        <span className="w-3 h-1 rounded-full bg-[#1890ff] inline-block" />
                        <span>Sales</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSeries((s) => ({ ...s, profit: !s.profit }))}
                        className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                          showSeries.profit ? 'text-slate-800' : 'text-slate-300 line-through'
                        }`}
                      >
                        <span className="w-3 h-1 rounded-full bg-[#8b5cf6] inline-block" />
                        <span>Profit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSeries((s) => ({ ...s, returns: !s.returns }))}
                        className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                          showSeries.returns ? 'text-slate-800' : 'text-slate-300 line-through'
                        }`}
                      >
                        <span className="w-3 h-1 rounded-full bg-[#f43f5e] inline-block" />
                        <span>Returns</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Hover Summary Strip */}
                  <div className="min-h-[28px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {hoveredSplineBucket ? (
                      <>
                        <span className="font-bold text-slate-900">
                          {hoveredSplineBucket.label}{' '}
                          {granularity === 'monthly' ? selectedYear : ''}
                        </span>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold">
                          <span className="text-[#1890ff]">
                            Sales: Rs. {hoveredSplineBucket.sales.toLocaleString()}
                          </span>
                          <span className="text-[#7c3aed]">
                            Profit: Rs. {hoveredSplineBucket.profit.toLocaleString()}
                          </span>
                          <span className="text-[#f43f5e]">
                            Returns: Rs. {hoveredSplineBucket.returns.toLocaleString()}
                          </span>
                        </div>
                      </>
                    ) : (
                      <span className="text-slate-400">
                        Hover over any month/year point to inspect exact Sales, Profit &amp; Returns
                      </span>
                    )}
                  </div>

                  {/* Smooth Spline Area SVG */}
                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${spW} ${spH}`}
                      className="w-full min-w-[500px] h-auto select-none"
                      role="img"
                      aria-label="Smooth spline chart of monthly sales, profit, and returns"
                    >
                      <defs>
                        <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1890ff" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#1890ff" stopOpacity="0.01" />
                        </linearGradient>
                        <linearGradient id="profitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>

                      {/* Dashed Y Grid */}
                      {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                        const y = spPadT + spPlotH - ratio * spPlotH;
                        const labelVal = Math.round(maxSplineValue * ratio);
                        return (
                          <g key={ratio}>
                            <line
                              x1={spPadL}
                              y1={y}
                              x2={spW - spPadR}
                              y2={y}
                              stroke="#e2e8f0"
                              strokeDasharray={ratio === 0 ? undefined : '4 4'}
                              strokeWidth="1"
                            />
                            <text
                              x={spPadL - 8}
                              y={y + 3.5}
                              textAnchor="end"
                              fontSize="10"
                              fill="#94a3b8"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {formatCompactPkr(labelVal).replace('Rs ', '')}
                            </text>
                          </g>
                        );
                      })}

                      {/* Smooth Area Fills */}
                      {showSeries.sales && (
                        <path d={salesPaths.areaPath} fill="url(#salesAreaGrad)" />
                      )}
                      {showSeries.profit && (
                        <path d={profitPaths.areaPath} fill="url(#profitAreaGrad)" />
                      )}

                      {/* Smooth Lines */}
                      {showSeries.sales && (
                        <path
                          d={salesPaths.linePath}
                          fill="none"
                          stroke="#1890ff"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                        />
                      )}
                      {showSeries.profit && (
                        <path
                          d={profitPaths.linePath}
                          fill="none"
                          stroke="#8b5cf6"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}
                      {showSeries.returns && (
                        <path
                          d={returnPaths.linePath}
                          fill="none"
                          stroke="#f43f5e"
                          strokeWidth="2"
                          strokeDasharray="5 4"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Hovered Crosshair */}
                      {hoveredSplineIdx >= 0 && salesPoints[hoveredSplineIdx] && (
                        <line
                          x1={salesPoints[hoveredSplineIdx].x}
                          y1={spPadT}
                          x2={salesPoints[hoveredSplineIdx].x}
                          y2={spBaselineY}
                          stroke="#cbd5e1"
                          strokeDasharray="3 3"
                          strokeWidth="1.2"
                        />
                      )}

                      {/* Interactive Hit Zones + Dots + X Labels */}
                      {chartBuckets.map((b, i) => {
                        const cx = salesPoints[i]?.x ?? spPadL;
                        const hitW = spPlotW / Math.max(1, chartBuckets.length);
                        const isHovered = hoveredBucketKey === b.key;

                        return (
                          <g
                            key={b.key}
                            onMouseEnter={() => setHoveredBucketKey(b.key)}
                            onMouseLeave={() => setHoveredBucketKey(null)}
                            className="cursor-pointer"
                          >
                            <rect
                              x={cx - hitW / 2}
                              y={spPadT}
                              width={hitW}
                              height={spPlotH + 22}
                              fill="transparent"
                            />
                            {isHovered && showSeries.sales && salesPoints[i] && (
                              <circle
                                cx={salesPoints[i].x}
                                cy={salesPoints[i].y}
                                r="5"
                                fill="#1890ff"
                                stroke="#ffffff"
                                strokeWidth="2"
                              />
                            )}
                            {isHovered && showSeries.profit && profitPoints[i] && (
                              <circle
                                cx={profitPoints[i].x}
                                cy={profitPoints[i].y}
                                r="5"
                                fill="#8b5cf6"
                                stroke="#ffffff"
                                strokeWidth="2"
                              />
                            )}
                            {isHovered && showSeries.returns && returnPoints[i] && (
                              <circle
                                cx={returnPoints[i].x}
                                cy={returnPoints[i].y}
                                r="4.5"
                                fill="#f43f5e"
                                stroke="#ffffff"
                                strokeWidth="2"
                              />
                            )}
                            <text
                              x={cx}
                              y={spH - 8}
                              textAnchor="middle"
                              fontSize="10.5"
                              fontWeight={isHovered ? '700' : '500'}
                              fill={isHovered ? '#1890ff' : '#64748b'}
                            >
                              {b.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>

              {/* ROW 3: Muse Asymmetric Split (Left Category/Ledger Progress Table + Right Latest Timeline) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Left Card (7 cols): Sales & Profit by Book Category (Muse Projects Table Style) */}
                <div className="xl:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Category Sales &amp; Profit Performance
                      </h2>
                      <p className="text-xs text-slate-500">
                        Selected scope{' '}
                        <span className="font-bold text-[#1890ff]">
                          {channelFilter === 'All' ? 'All Channels' : channelFilter}
                        </span>
                      </p>
                    </div>

                    {/* ALL / ONLINE / SCHOOL BULK / WALK-IN pills (Muse ALL/ONLINE/STORES style) */}
                    <div className="inline-flex items-center rounded-lg border border-slate-200 overflow-hidden text-[11px] font-bold">
                      {[
                        { id: 'All', label: 'ALL' },
                        { id: 'Online Store', label: 'ONLINE' },
                        { id: 'School Bulk', label: 'BULK' },
                        { id: 'North Karachi Walk-in', label: 'SHOP' },
                      ].map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setChannelFilter(ch.id)}
                          className={`px-3 py-1.5 transition-colors cursor-pointer ${
                            channelFilter === ch.id
                              ? 'bg-blue-50 text-[#1890ff]'
                              : 'bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-2.5 pr-3">Book Division</th>
                          <th className="py-2.5 pr-3 text-right">Sales</th>
                          <th className="py-2.5 pr-3 text-right">Returns</th>
                          <th className="py-2.5 pr-3 text-right">Net Profit</th>
                          <th className="py-2.5 w-36">Margin / Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {categoryBreakdown.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-400">
                              No category data recorded in this view yet.
                            </td>
                          </tr>
                        ) : (
                          categoryBreakdown.map((cat) => (
                            <tr key={cat.category} className="hover:bg-slate-50/70">
                              <td className="py-3.5 pr-3">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#1890ff] flex items-center justify-center shrink-0">
                                    <BookOpen className="w-3.5 h-3.5" />
                                  </span>
                                  <div>
                                    <p className="font-bold text-slate-800">{cat.category}</p>
                                    <p className="text-[11px] text-slate-400">
                                      {cat.units} copies supplied
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 pr-3 text-right font-mono font-bold text-slate-700 tabular-nums whitespace-nowrap">
                                Rs. {cat.sales.toLocaleString()}
                              </td>
                              <td className="py-3.5 pr-3 text-right font-mono font-semibold text-rose-600 tabular-nums whitespace-nowrap">
                                {cat.returns > 0 ? `-Rs. ${cat.returns.toLocaleString()}` : '—'}
                              </td>
                              <td className="py-3.5 pr-3 text-right font-mono font-bold text-emerald-600 tabular-nums whitespace-nowrap">
                                +Rs. {cat.profit.toLocaleString()}
                              </td>
                              <td className="py-3.5">
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[10px] font-bold text-slate-500">
                                    <span>{cat.marginPct}% margin</span>
                                    <span>{cat.sharePct}%</span>
                                  </div>
                                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-[#1890ff] to-[#6366f1] rounded-full"
                                      style={{ width: `${cat.sharePct}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Card (5 cols): Latest Orders & Activity Timeline (Muse Orders History Style) */}
                <div className="xl:col-span-5 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Latest Sales &amp; Returns History
                      </h2>
                      <p className="text-xs text-slate-500">
                        newest activity{' '}
                        <span className="font-bold text-emerald-500">
                          {tableRows.length} total
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('ledger')}
                      className="text-xs font-bold text-[#1890ff] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  {tableRows.length === 0 ? (
                    <p className="text-xs text-slate-400 py-10 text-center">
                      No recent sales or return transactions in this scope.
                    </p>
                  ) : (
                    <div className="relative pl-5 space-y-4">
                      <span
                        className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-slate-100"
                        aria-hidden="true"
                      />
                      {tableRows.slice(0, 6).map((item) => {
                        const ringColor =
                          item.type === 'return'
                            ? 'border-rose-500'
                            : item.source === 'firestore'
                              ? 'border-[#1890ff]'
                              : 'border-emerald-500';
                        return (
                          <div key={item.id} className="relative flex items-start justify-between gap-3">
                            <span
                              className={`absolute -left-5 top-1 w-3.5 h-3.5 rounded-full bg-white border-[3px] ${ringColor}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {item.type === 'return' ? '-' : ''}Rs.{' '}
                                {item.grossAmountPkr.toLocaleString()} — {item.customerName}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                {item.date} · {item.orderRef} · {item.bookTitle}
                              </p>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                                item.type === 'return'
                                  ? 'bg-rose-50 text-rose-600'
                                  : 'bg-emerald-50 text-emerald-600'
                              }`}
                            >
                              {item.type === 'return' ? 'Return' : `+Rs ${item.netProfitPkr.toLocaleString()}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => void fetchLedger()}
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-[#1890ff] cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingLedger ? 'animate-spin' : ''}`} />
                      <span>Refresh Data</span>
                    </button>
                    <span className="text-[11px] text-slate-400">
                      Est. Online Margin: {firestoreMarginPct}%
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* FULL LEDGER SECTION OR OVERVIEW EXPANDED LEDGER */}
          {(activeSection === 'ledger' || activeSection === 'analytics') && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Complete Sales, Returns &amp; Profit Ledger ({tableRows.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Includes logged POS/Bulk transactions and synced online orders.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'sale', label: 'Sales' },
                      { id: 'return', label: 'Returns' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTableFilter(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        tableFilter === t.id
                          ? 'bg-[#1890ff] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}

                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 ml-2">
                    <span>Online Margin %:</span>
                    <input
                      type="number"
                      min={5}
                      max={70}
                      value={firestoreMarginPct}
                      onChange={(e) =>
                        setFirestoreMarginPct(Math.max(5, Math.min(70, Number(e.target.value) || 28)))
                      }
                      className="w-14 px-2 py-1 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    />
                  </label>

                  {isOwnerRole &&
                    ledgerEntries.length > 0 &&
                    (confirmClearMode === 'all' ? (
                      <div className="inline-flex items-center gap-1.5 ml-1">
                        <button
                          type="button"
                          disabled={clearingLedger}
                          onClick={() => void handleClearLedger('all')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {clearingLedger ? 'Clearing...' : 'Confirm Clear All'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearMode(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearMode('all')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear All Sales</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pr-3">Date &amp; Ref</th>
                      <th className="py-2.5 pr-3">Customer / Book</th>
                      <th className="py-2.5 pr-3">Channel</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-3 text-right">Amount</th>
                      <th className="py-2.5 pr-3 text-right">Cost</th>
                      <th className="py-2.5 pr-3 text-right">Net Profit</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          No entries match your filters.
                        </td>
                      </tr>
                    ) : (
                      tableRows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <p className="font-mono font-bold text-slate-800">{row.date}</p>
                            <p className="font-mono text-[10px] text-slate-400">{row.orderRef}</p>
                          </td>
                          <td className="py-3 pr-3 max-w-[240px]">
                            <p className="font-bold text-slate-900 truncate">{row.customerName}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {row.bookTitle} (×{row.quantity})
                            </p>
                          </td>
                          <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">
                            {row.channel}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-md font-bold text-[10px] uppercase ${
                                row.type === 'sale'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {row.statusLabel}
                            </span>
                          </td>
                          <td
                            className={`py-3 pr-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              row.type === 'return' ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {row.type === 'return' ? '-' : ''}Rs.{' '}
                            {row.grossAmountPkr.toLocaleString()}
                          </td>
                          <td className="py-3 pr-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            Rs. {row.costAmountPkr.toLocaleString()}
                          </td>
                          <td
                            className={`py-3 pr-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              row.netProfitPkr >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {row.netProfitPkr >= 0 ? '+' : '-'}Rs.{' '}
                            {Math.abs(row.netProfitPkr).toLocaleString()}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (row.source === 'ledger') {
                                    const entry = ledgerEntries.find((e) => e.id === row.id);
                                    if (entry) {
                                      setActiveInvoice({
                                        draft: invoiceDraftFromLedger(entry),
                                        autoPrint: true,
                                      });
                                    }
                                  } else {
                                    const order = adminOrders.find(
                                      (o) =>
                                        o.orderId === row.orderRef ||
                                        `fs-${o.orderId}` === row.id
                                    );
                                    if (order) {
                                      setActiveInvoice({
                                        draft: invoiceDraftFromOrder(order),
                                        autoPrint: true,
                                      });
                                    }
                                  }
                                }}
                                title="Print invoice / receipt"
                                aria-label={`Print invoice for ${row.orderRef}`}
                                className="p-1.5 rounded-lg text-[#1d4ed8] hover:bg-blue-50 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              {row.source === 'ledger' ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteEntry(row.id)}
                                  title="Delete entry"
                                  aria-label={`Delete ${row.orderRef}`}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveSection('orders')}
                                  className="text-[11px] font-bold text-[#1890ff] hover:underline cursor-pointer"
                                >
                                  Manage
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LIVE FIRESTORE ORDERS SECTION */}
          {activeSection === 'orders' && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Live Online Customer Orders ({adminOrders.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Update status to <strong>returned</strong> anytime to deduct from net sales and
                    update return charts immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenFulfillmentDesk}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Open Quotes &amp; Inquiries Desk
                </button>
              </div>

              {!user || !isGoogleAdmin ? (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-900">
                    Connect Google Admin to Manage Online Checkout Orders
                  </p>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="px-4 py-2 rounded-xl bg-[#1890ff] text-white text-xs font-bold cursor-pointer"
                  >
                    Sign In with naimalenterprices2026@gmail.com
                  </button>
                </div>
              ) : adminOrders.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No online customer orders have been placed in Firestore yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {adminOrders.map((order) => (
                    <div
                      key={order.orderId}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {order.customerName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {order.orderId} · {formatDateYmd(getTimestampMillis(order.createdAt))}
                          </p>
                        </div>
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void handleInlineOrderStatus(order.orderId, e.target.value as OrderStatus)
                          }
                          aria-label={`Order status for ${order.orderId}`}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="dispatched">dispatched</option>
                          <option value="delivered">delivered</option>
                          <option value="returned">returned</option>
                        </select>
                      </div>

                      <div className="bg-white rounded-xl p-2.5 border border-slate-100 text-xs space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={`${order.orderId}-${idx}`} className="flex justify-between">
                            <span className="text-slate-700 font-medium">
                              {item.title} × {item.quantity}
                            </span>
                            <span className="font-mono font-bold text-slate-900">
                              Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                        <a
                          href={`https://wa.me/${order.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                            `Salam ${order.customerName}, update on your Naimal Book Shop order ${order.orderId} (PKR ${order.totalAmount.toLocaleString()}).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp {order.customerPhone}</span>
                        </a>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-sm text-[#1890ff]">
                            Rs. {order.totalAmount.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveInvoice({
                                draft: invoiceDraftFromOrder(order),
                                autoPrint: true,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Print Invoice</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* INVOICES & PRINTABLE QUOTATIONS SECTION */}
          {activeSection === 'invoices' && (
            <AdminInvoicesManager
              adminOrders={adminOrders}
              adminQuotes={adminQuotes}
              ledgerEntries={canViewLedger ? ledgerEntries : []}
              canViewLedger={canViewLedger}
              onOpenInvoice={(draft, autoPrint = false) =>
                setActiveInvoice({ draft, autoPrint })
              }
            />
          )}

          {/* BOOKS & PRICES MANAGER SECTION */}
          {activeSection === 'catalog' && adminToken && canAccessSection(adminRole, 'catalog') && (
            <AdminCatalogManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
          )}

          {/* OFFERS & DEALS POPUP MANAGER SECTION */}
          {activeSection === 'offers' && adminToken && canAccessSection(adminRole, 'offers') && (
            <AdminPromoManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
          )}

          {/* FLASH SALE & COUNTDOWN MANAGER SECTION */}
          {activeSection === 'flash_sale' && adminToken && canAccessSection(adminRole, 'flash_sale') && (
            <AdminFlashSaleManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
          )}

          {/* MARQUEE, COMBOS & GRADE BUNDLES MANAGER SECTION */}
          {activeSection === 'storefront_promos' &&
            adminToken &&
            canAccessSection(adminRole, 'storefront_promos') && (
              <AdminStorefrontPromosManager
                adminToken={adminToken}
                onUnauthorized={onSignOutAdmin}
              />
            )}

          {/* HEADER TABS & CUSTOM BOOK LEVELS MANAGER SECTION (Owner Only) */}
          {activeSection === 'header_nav' &&
            adminToken &&
            canAccessSection(adminRole, 'header_nav') && (
              <AdminHeaderNavManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
            )}

          {/* SOCIAL MEDIA, CUSTOMER REVIEWS & NEWSLETTER MANAGER */}
          {activeSection === 'social_reviews' &&
            adminToken &&
            canAccessSection(adminRole, 'social_reviews') && (
              <AdminSocialAndReviewsManager
                adminToken={adminToken}
                onUnauthorized={onSignOutAdmin}
              />
            )}

          {/* PARTNERS & LOGOS MANAGER SECTION */}
          {activeSection === 'partners' && adminToken && canAccessSection(adminRole, 'partners') && (
            <AdminPartnersManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
          )}

          {/* TEAM & DEPARTMENT ACCESS MANAGER (Owner Only) */}
          {activeSection === 'team' && adminToken && canManageTeam && (
            <AdminTeamManager adminToken={adminToken} onUnauthorized={onSignOutAdmin} />
          )}
        </div>
      </div>

      {/* Add Sale / Return Modal */}
      {showAddForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Sale or Book Return"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#1890ff] to-[#2563eb] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Record Sale or Return</h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLedgerEntry} className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEntryType('sale')}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    entryType === 'sale'
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Book Sale (+)
                </button>
                <button
                  type="button"
                  onClick={() => setEntryType('return')}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    entryType === 'return'
                      ? 'bg-rose-600 text-white border-rose-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Book Return (-)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Channel
                  </label>
                  <select
                    value={entryChannel}
                    onChange={(e) =>
                      setEntryChannel(
                        e.target.value as 'Online Store' | 'School Bulk' | 'North Karachi Walk-in'
                      )
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Online Store">Online Store</option>
                    <option value="School Bulk">School Bulk</option>
                    <option value="North Karachi Walk-in">North Karachi Walk-in</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Customer or School Name
                  </label>
                  <input
                    type="text"
                    required
                    value={entryCustomer}
                    onChange={(e) => setEntryCustomer(e.target.value)}
                    placeholder="e.g. Beaconhouse School"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice / Order Ref
                  </label>
                  <input
                    type="text"
                    value={entryRef}
                    onChange={(e) => setEntryRef(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Book Title / Bundle
                  </label>
                  <input
                    type="text"
                    required
                    value={entryBookTitle}
                    onChange={(e) => setEntryBookTitle(e.target.value)}
                    placeholder="e.g. Cambridge O Level Physics"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={entryCategory}
                    onChange={(e) => setEntryCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={entryQty}
                    onChange={(e) => setEntryQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount Rs.
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={entryGross}
                    onChange={(e) => setEntryGross(e.target.value)}
                    placeholder="e.g. 22000"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cost Rs.
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={entryCost}
                    onChange={(e) => setEntryCost(e.target.value)}
                    placeholder="Auto 72%"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  placeholder="Optional remark or return reason"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEntry}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1890ff] hover:bg-blue-600 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {savingEntry ? 'Saving...' : 'Save to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeInvoice && (
        <InvoicePrintModal
          initialDraft={activeInvoice.draft}
          autoPrint={activeInvoice.autoPrint}
          onClose={() => setActiveInvoice(null)}
        />
      )}
    </div>
  );
}
