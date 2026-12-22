/// <reference types="node" />
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_CATEGORIES, CATALOG_BOOKS } from '../src/data/catalog.ts';
import { DEFAULT_PARTNERS } from '../src/data/partners.ts';
import { STATIONERY_ITEMS } from '../src/data/stationery.ts';
import { DEFAULT_STOREFRONT_PROMOS } from '../src/data/storefrontPromos.ts';
import type {
  BookCategory,
  BookItem,
  ClientPartner,
  ComboDealConfig,
  FlashSaleConfig,
  GradeBundleConfig,
  MarqueeItem,
  PartnerCrestStyle,
  PromoPopupConfig,
  PromoTheme,
  SalesLedgerEntry,
  StationeryGroup,
  StorefrontPromosConfig,
  StorePage,
  StudyLevel,
} from '../src/types/books.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'admin-store.json');
const VALID_CATALOG_IDS = new Set([
  ...CATALOG_BOOKS.map((b) => b.id),
  ...STATIONERY_ITEMS.map((s) => s.id),
]);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const DEFAULT_ADMIN_USERNAME = 'naimalenterprices2026@gmail.com';
const VALID_CHANNELS = new Set(['Online Store', 'School Bulk', 'North Karachi Walk-in']);

interface StoredCredential {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface CatalogItemOverride {
  title?: string;
  author?: string;
  publisher?: string;
  edition?: string;
  isbn?: string;
  synopsis?: string;
  availability?: 'In Stock' | 'Bulk Available' | 'On Order';
  pricePkr?: number;
  originalPricePkr?: number | null;
  coverImage?: string | null;
  updatedAtMs: number;
}

const VALID_STUDY_LEVELS = new Set<StudyLevel>([
  'children',
  'olevel',
  'alevel',
  'university',
  'medical',
  'novels',
  'stationery',
]);
const VALID_BOOK_CATEGORIES = new Set<BookCategory>([
  ...ALL_CATEGORIES,
  'Office & Corporate Stationery',
]);
const VALID_STATIONERY_GROUPS = new Set<StationeryGroup>([
  'Paper & Printing',
  'Filing & Archives',
  'Writing & Desk',
  'Boards & Presentation',
  'Corporate Executive',
]);
const COVER_PALETTE_PRESETS: Record<StudyLevel, BookItem['coverPalette']> = {
  children: { bg: '#1D4ED8', accent: '#FACC15', text: '#FFFFFF', motif: 'wave' },
  olevel: { bg: '#0B1F44', accent: '#FACC15', text: '#FFFFFF', motif: 'grid' },
  alevel: { bg: '#153570', accent: '#FACC15', text: '#FFFFFF', motif: 'crest' },
  university: { bg: '#09090B', accent: '#FACC15', text: '#FFFFFF', motif: 'column' },
  medical: { bg: '#0F4C5C', accent: '#2DD4BF', text: '#FFFFFF', motif: 'crest' },
  novels: { bg: '#1E293B', accent: '#FACC15', text: '#FFFFFF', motif: 'folio' },
  stationery: { bg: '#065F46', accent: '#34D399', text: '#FFFFFF', motif: 'grid' },
};

const VALID_PROMO_THEMES = new Set<PromoTheme>(['royal', 'emerald', 'gold', 'crimson']);
const VALID_PROMO_TARGET_PAGES = new Set<Exclude<StorePage, 'admin'>>([
  'home',
  'children',
  'olevel',
  'alevel',
  'university',
  'medical',
  'novels',
  'stationery',
]);

const DEFAULT_PROMO_POPUP: PromoPopupConfig = {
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
  updatedAtMs: 0,
};

const DEFAULT_FLASH_SALE_END_ISO = () =>
  new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

const DEFAULT_FLASH_SALE: FlashSaleConfig = {
  enabled: true,
  badgeText: 'DEAL OF THE WEEK · LIMITED STOCK',
  title: 'Flash Sale: Best-Selling Academic & Novel Editions',
  subtitle:
    'Lock in special PKR pricing on top Cambridge O Level, Medical, and Urdu Novel titles before the countdown hits zero.',
  discountLabel: 'UP TO 20% OFF',
  endDateIso: DEFAULT_FLASH_SALE_END_ISO(),
  bookIds: [
    'bk-olevel-physics',
    'bk-cambridge-env-pak',
    'bk-novel-peer',
    'bk-nurse-potter',
  ],
  updatedAtMs: 0,
};

interface AdminStoreData {
  credential?: StoredCredential;
  ledger: SalesLedgerEntry[];
  catalogOverrides?: Record<string, CatalogItemOverride>;
  customCatalogItems?: BookItem[];
  removedCatalogIds?: string[];
  promoPopup?: PromoPopupConfig;
  flashSale?: FlashSaleConfig;
  storefrontPromos?: StorefrontPromosConfig;
  partners?: ClientPartner[];
}

const VALID_CREST_STYLES = new Set<PartnerCrestStyle>([
  'shield',
  'dome',
  'laurel',
  'starbook',
  'pillars',
  'diamond',
  'compass',
  'crown',
]);
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function validateAllowedImageUrl(raw: unknown): string | null | 'invalid' {
  if (raw === null || raw === '') return null;
  if (typeof raw !== 'string') return undefined as unknown as null;
  const trimmed = raw.trim().slice(0, 400);
  if (!trimmed) return null;
  const isAllowedLocal =
    trimmed.startsWith('/assets/') || trimmed.startsWith('/api/catalog/uploads/');
  if (isAllowedLocal) return trimmed;
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') return trimmed;
    } catch {
      return 'invalid';
    }
  }
  return 'invalid';
}

function sanitizePalette(raw: unknown, fallback: ClientPartner['palette']): ClientPartner['palette'] {
  if (!raw || typeof raw !== 'object') return fallback;
  const p = raw as Partial<ClientPartner['palette']>;
  return {
    bg: typeof p.bg === 'string' && HEX_COLOR_PATTERN.test(p.bg) ? p.bg : fallback.bg,
    ring: typeof p.ring === 'string' && HEX_COLOR_PATTERN.test(p.ring) ? p.ring : fallback.ring,
    accent:
      typeof p.accent === 'string' && HEX_COLOR_PATTERN.test(p.accent) ? p.accent : fallback.accent,
    text: typeof p.text === 'string' && HEX_COLOR_PATTERN.test(p.text) ? p.text : fallback.text,
  };
}

interface AuthenticatedRequest extends Request {
  adminUsername?: string;
}

function ensureStoreDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function ensureUploadsDir() {
  ensureStoreDir();
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

let cachedStore: AdminStoreData | null = null;
let cachedStoreMtimeMs = -1;

function readStore(): AdminStoreData {
  ensureStoreDir();
  if (!fs.existsSync(STORE_PATH)) {
    cachedStore = null;
    cachedStoreMtimeMs = -1;
    return { ledger: [], catalogOverrides: {}, customCatalogItems: [], removedCatalogIds: [] };
  }
  try {
    const stat = fs.statSync(STORE_PATH);
    if (cachedStore && stat.mtimeMs === cachedStoreMtimeMs) {
      return cachedStore;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminStoreData>;
    const normalized: AdminStoreData = {
      credential: parsed.credential,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      catalogOverrides:
        parsed.catalogOverrides && typeof parsed.catalogOverrides === 'object'
          ? parsed.catalogOverrides
          : {},
      customCatalogItems: Array.isArray(parsed.customCatalogItems)
        ? parsed.customCatalogItems
        : [],
      removedCatalogIds: Array.isArray(parsed.removedCatalogIds)
        ? parsed.removedCatalogIds.filter((id): id is string => typeof id === 'string')
        : [],
      promoPopup:
        parsed.promoPopup && typeof parsed.promoPopup === 'object'
          ? { ...DEFAULT_PROMO_POPUP, ...parsed.promoPopup }
          : undefined,
      flashSale:
        parsed.flashSale && typeof parsed.flashSale === 'object'
          ? {
              ...DEFAULT_FLASH_SALE,
              ...parsed.flashSale,
              bookIds: Array.isArray(parsed.flashSale.bookIds)
                ? parsed.flashSale.bookIds.filter((id): id is string => typeof id === 'string')
                : DEFAULT_FLASH_SALE.bookIds,
            }
          : undefined,
      storefrontPromos:
        parsed.storefrontPromos && typeof parsed.storefrontPromos === 'object'
          ? normalizeStorefrontPromos(parsed.storefrontPromos)
          : undefined,
      partners: Array.isArray(parsed.partners)
        ? parsed.partners.filter(
            (p): p is ClientPartner =>
              Boolean(p) && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string'
          )
        : undefined,
    };
    cachedStore = normalized;
    cachedStoreMtimeMs = stat.mtimeMs;
    return normalized;
  } catch {
    return { ledger: [], catalogOverrides: {}, customCatalogItems: [], removedCatalogIds: [] };
  }
}

function normalizeStorefrontPromos(raw: Partial<StorefrontPromosConfig>): StorefrontPromosConfig {
  const validTones = new Set(['gold', 'blue', 'plain']);
  const marqueeRaw = raw.marquee && typeof raw.marquee === 'object' ? raw.marquee : undefined;
  const marqueeItems: MarqueeItem[] =
    marqueeRaw && Array.isArray(marqueeRaw.items)
      ? marqueeRaw.items
          .filter((item): item is MarqueeItem => Boolean(item) && typeof item === 'object')
          .map((item, idx) => {
            const text = sanitizeText(item.text, 160);
            const highlight = sanitizeText(item.highlight, 60);
            const tone = validTones.has(item.tone) ? item.tone : 'gold';
            return {
              id: sanitizeText(item.id, 60) || `mq_${idx + 1}`,
              ...(highlight ? { highlight } : {}),
              text,
              tone,
            };
          })
          .filter((item) => item.text.length > 0 || (item.highlight && item.highlight.length > 0))
          .slice(0, 12)
      : DEFAULT_STOREFRONT_PROMOS.marquee.items;

  const combos: ComboDealConfig[] = Array.isArray(raw.combos)
    ? raw.combos
        .filter((c): c is ComboDealConfig => Boolean(c) && typeof c === 'object')
        .map((c, idx) => {
          const uniqueIds: string[] = [];
          if (Array.isArray(c.bookIds)) {
            for (const id of c.bookIds) {
              if (typeof id === 'string') {
                const clean = sanitizeText(id, 80);
                if (clean && !uniqueIds.includes(clean)) uniqueIds.push(clean);
              }
              if (uniqueIds.length >= 6) break;
            }
          }
          return {
            id: sanitizeText(c.id, 80) || `combo_${idx + 1}`,
            tag: sanitizeText(c.tag, 40) || 'Combo Set',
            title: sanitizeText(c.title, 120),
            subtitle: sanitizeText(c.subtitle, 240),
            bookIds: uniqueIds,
          };
        })
        .filter((c) => c.title.length >= 2 && c.bookIds.length >= 2)
        .slice(0, 12)
    : DEFAULT_STOREFRONT_PROMOS.combos;

  const gradeBundles: GradeBundleConfig[] = Array.isArray(raw.gradeBundles)
    ? raw.gradeBundles
        .filter((g): g is GradeBundleConfig => Boolean(g) && typeof g === 'object')
        .map((g, idx) => {
          const uniqueIds: string[] = [];
          if (Array.isArray(g.itemIds)) {
            for (const id of g.itemIds) {
              if (typeof id === 'string') {
                const clean = sanitizeText(id, 80);
                if (clean && !uniqueIds.includes(clean)) uniqueIds.push(clean);
              }
              if (uniqueIds.length >= 16) break;
            }
          }
          const label = sanitizeText(g.label, 120);
          return {
            id: sanitizeText(g.id, 80) || `grade_${idx + 1}`,
            label,
            shortLabel: sanitizeText(g.shortLabel, 40) || label.slice(0, 18),
            description: sanitizeText(g.description, 240),
            itemIds: uniqueIds,
          };
        })
        .filter((g) => g.label.length >= 2 && g.itemIds.length >= 1)
        .slice(0, 10)
    : DEFAULT_STOREFRONT_PROMOS.gradeBundles;

  return {
    marquee: {
      enabled: marqueeRaw && typeof marqueeRaw.enabled === 'boolean' ? marqueeRaw.enabled : true,
      whatsappLabel:
        sanitizeText(marqueeRaw?.whatsappLabel, 40) ||
        DEFAULT_STOREFRONT_PROMOS.marquee.whatsappLabel,
      items: marqueeItems.length > 0 ? marqueeItems : DEFAULT_STOREFRONT_PROMOS.marquee.items,
    },
    combos,
    gradeBundles,
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : 0,
  };
}

export function readPartners(): ClientPartner[] {
  const store = readStore();
  return Array.isArray(store.partners) ? store.partners : DEFAULT_PARTNERS;
}

export function readPromoPopupConfig(): PromoPopupConfig {
  const store = readStore();
  return store.promoPopup ? { ...DEFAULT_PROMO_POPUP, ...store.promoPopup } : DEFAULT_PROMO_POPUP;
}

export function readFlashSaleConfig(): FlashSaleConfig {
  const store = readStore();
  if (store.flashSale) {
    return {
      ...DEFAULT_FLASH_SALE,
      ...store.flashSale,
      bookIds: Array.isArray(store.flashSale.bookIds)
        ? store.flashSale.bookIds.filter((id): id is string => typeof id === 'string')
        : DEFAULT_FLASH_SALE.bookIds,
    };
  }
  return DEFAULT_FLASH_SALE;
}

export function readStorefrontPromosConfig(): StorefrontPromosConfig {
  const store = readStore();
  return store.storefrontPromos ? store.storefrontPromos : DEFAULT_STOREFRONT_PROMOS;
}

export function readCatalogOverrides(): Record<string, CatalogItemOverride> {
  return readStore().catalogOverrides ?? {};
}

export function readCatalogSnapshot(): {
  overrides: Record<string, CatalogItemOverride>;
  customItems: BookItem[];
  removedIds: string[];
} {
  const store = readStore();
  return {
    overrides: store.catalogOverrides ?? {},
    customItems: store.customCatalogItems ?? [],
    removedIds: store.removedCatalogIds ?? [],
  };
}

function writeStore(data: AdminStoreData) {
  ensureStoreDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
  try {
    cachedStore = data;
    cachedStoreMtimeMs = fs.statSync(STORE_PATH).mtimeMs;
  } catch {
    cachedStore = null;
    cachedStoreMtimeMs = -1;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function safeCompareHex(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const bufA = Buffer.from(aHex, 'hex');
  const bufB = Buffer.from(bHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + SESSION_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const bufProvided = Buffer.from(sigB64, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');
  if (bufProvided.length !== bufExpected.length) return null;
  if (!crypto.timingSafeEqual(bufProvided, bufExpected)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { sub?: string; role?: string; exp?: number };
    if (decoded.role !== 'admin' || !decoded.sub || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const username = verifyAdminToken(token);
  if (!username) {
    res.status(401).json({ error: 'Admin session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminUsername = username;
  next();
}

function sanitizeText(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function buildBaselineLedgerEntries(): SalesLedgerEntry[] {
  const now = new Date();
  const cy = now.getFullYear();
  const py = cy - 1;
  const curMonth = now.getMonth() + 1;
  const pad = (n: number) => String(n).padStart(2, '0');
  const clampMonth = (offsetBack: number) => {
    const d = new Date(cy, now.getMonth() - offsetBack, Math.min(now.getDate(), 25));
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const rows: Omit<SalesLedgerEntry, 'id' | 'createdAtMs'>[] = [
    {
      date: `${py}-04-14`,
      type: 'sale',
      orderRef: `INV-${py}-104`,
      customerName: 'Pakistan International School Jeddah',
      bookTitle: 'Cambridge O Level Coursebook Bundle',
      category: 'Cambridge Curriculum Books',
      quantity: 180,
      grossAmountPkr: 396000,
      costAmountPkr: 277200,
      channel: 'School Bulk',
      notes: 'Term 1 international school consignment',
    },
    {
      date: `${py}-08-22`,
      type: 'sale',
      orderRef: `INV-${py}-219`,
      customerName: 'Indus University Central Library',
      bookTitle: 'Algorithms, Data Structures & Constitutional Law Set',
      category: 'University and Academic Books',
      quantity: 95,
      grossAmountPkr: 542000,
      costAmountPkr: 384800,
      channel: 'School Bulk',
      notes: 'Fall semester library acquisition',
    },
    {
      date: `${py}-09-10`,
      type: 'return',
      orderRef: `RET-${py}-018`,
      customerName: 'Indus University Central Library',
      bookTitle: 'Corporate Finance 5th Ed (Surplus Copies)',
      category: 'Business and Management Books',
      quantity: 6,
      grossAmountPkr: 36900,
      costAmountPkr: 25800,
      channel: 'School Bulk',
      notes: 'Duplicate shipment return credit',
    },
    {
      date: `${py}-11-18`,
      type: 'sale',
      orderRef: `INV-${py}-340`,
      customerName: 'Beaconhouse School North Campus',
      bookTitle: 'Cambridge Primary & Lower Secondary Sets',
      category: 'School and College Textbooks',
      quantity: 140,
      grossAmountPkr: 294000,
      costAmountPkr: 208700,
      channel: 'School Bulk',
      notes: 'Annual mid-term restock',
    },
    {
      date: clampMonth(5),
      type: 'sale',
      orderRef: `INV-${cy}-401`,
      customerName: 'Al Hameed School Karachi',
      bookTitle: 'The Environment of Pakistan & History 3rd Ed',
      category: 'Cambridge Curriculum Books',
      quantity: 110,
      grossAmountPkr: 265000,
      costAmountPkr: 185500,
      channel: 'School Bulk',
      notes: 'O Level Pakistan Studies batch',
    },
    {
      date: clampMonth(4),
      type: 'sale',
      orderRef: `INV-${cy}-428`,
      customerName: 'Commander Schooling System',
      bookTitle: 'Phonics & First Words + Junior Classics',
      category: 'School and College Textbooks',
      quantity: 160,
      grossAmountPkr: 248000,
      costAmountPkr: 168600,
      channel: 'School Bulk',
      notes: 'Primary wing annual book fair stock',
    },
    {
      date: clampMonth(3),
      type: 'sale',
      orderRef: `POS-${cy}-512`,
      customerName: 'Sector 5A/3 Retail Walk-in Sales',
      bookTitle: 'Cambridge O & A Level Science & CS Guides',
      category: 'O Level and A Level Books',
      quantity: 82,
      grossAmountPkr: 238500,
      costAmountPkr: 164500,
      channel: 'North Karachi Walk-in',
      notes: 'Monthly counter retail consolidated',
    },
    {
      date: clampMonth(3),
      type: 'return',
      orderRef: `RET-${cy}-041`,
      customerName: 'Tariq Iqbal (Retail Exchange)',
      bookTitle: 'AS & A Level Chemistry 9701',
      category: 'O Level and A Level Books',
      quantity: 4,
      grossAmountPkr: 15400,
      costAmountPkr: 10800,
      channel: 'North Karachi Walk-in',
      notes: 'Subject switch exchange return',
    },
    {
      date: clampMonth(2),
      type: 'sale',
      orderRef: `INV-${cy}-603`,
      customerName: 'High Court Bar Associates',
      bookTitle: 'Principles of Constitutional & Commercial Law',
      category: 'Law Books',
      quantity: 45,
      grossAmountPkr: 268000,
      costAmountPkr: 187600,
      channel: 'Online Store',
      notes: 'Chambers reference delivery',
    },
    {
      date: clampMonth(1),
      type: 'sale',
      orderRef: `INV-${cy}-689`,
      customerName: 'Pakistan International School Jeddah',
      bookTitle: 'English Language 3rd Ed & O Level Physics',
      category: 'Cambridge Curriculum Books',
      quantity: 210,
      grossAmountPkr: 418000,
      costAmountPkr: 288400,
      channel: 'School Bulk',
      notes: 'Export curriculum batch',
    },
    {
      date: clampMonth(1),
      type: 'return',
      orderRef: `RET-${cy}-072`,
      customerName: 'Al Hameed School Karachi',
      bookTitle: 'CS Study & Revision Guide 2nd Ed (Damaged Transit)',
      category: 'Cambridge Curriculum Books',
      quantity: 5,
      grossAmountPkr: 10500,
      costAmountPkr: 7350,
      channel: 'School Bulk',
      notes: 'Transit corner damage return',
    },
    {
      date: `${cy}-${pad(curMonth)}-${pad(Math.max(1, Math.min(now.getDate(), 28)))}`,
      type: 'sale',
      orderRef: `ORD-${cy}-745`,
      customerName: 'Beaconhouse School Senior Wing',
      bookTitle: 'Cambridge IGCSE & O Level Computer Science + Physics',
      category: 'Cambridge Curriculum Books',
      quantity: 64,
      grossAmountPkr: 138400,
      costAmountPkr: 95500,
      channel: 'Online Store',
      notes: 'Latest O Level examination prep batch',
    },
  ];

  const baseTs = Date.now();
  return rows.map((row, i) => ({
    ...row,
    id: `led_seed_${baseTs}_${i + 1}`,
    createdAtMs: baseTs - (rows.length - i) * 60_000,
  }));
}

export function createAdminRouter() {
  const router = express.Router();

  router.get('/auth/status', (_req: Request, res: Response) => {
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    const envUsername = process.env.ADMIN_USERNAME?.trim() || DEFAULT_ADMIN_USERNAME;
    const store = readStore();

    if (envPassword) {
      res.json({
        configured: true,
        envManaged: true,
        defaultUsername: envUsername,
      });
      return;
    }

    res.json({
      configured: Boolean(store.credential),
      envManaged: false,
      defaultUsername: store.credential?.username || DEFAULT_ADMIN_USERNAME,
    });
  });

  router.post('/auth/setup', (req: Request, res: Response) => {
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envPassword) {
      res.status(409).json({
        error: 'Admin credentials are already configured via environment secrets.',
      });
      return;
    }

    const store = readStore();
    if (store.credential) {
      res.status(409).json({
        error: 'Admin password has already been claimed. Please sign in with your password.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const username = sanitizeText(body?.username, 120) || DEFAULT_ADMIN_USERNAME;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (username.length < 3) {
      res.status(400).json({ error: 'Username or email must be at least 3 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    store.credential = {
      username,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = signAdminToken(username);
    res.status(201).json({ token, username });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const body = req.body as { username?: unknown; password?: unknown };
    const usernameInput = sanitizeText(body?.username, 120);
    const passwordInput = typeof body?.password === 'string' ? body.password : '';

    if (!usernameInput || !passwordInput) {
      res.status(400).json({ error: 'Please enter both admin username/email and password.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    const envUsername = process.env.ADMIN_USERNAME?.trim();

    if (envPassword) {
      const validUser = envUsername
        ? safeCompareStrings(usernameInput.toLowerCase(), envUsername.toLowerCase())
        : safeCompareStrings(usernameInput.toLowerCase(), DEFAULT_ADMIN_USERNAME.toLowerCase()) ||
          safeCompareStrings(usernameInput.toLowerCase(), 'admin');

      const validPass = safeCompareStrings(passwordInput, envPassword);
      if (!validUser || !validPass) {
        res.status(401).json({ error: 'Invalid admin username or password.' });
        return;
      }

      const resolvedUser = envUsername || usernameInput;
      res.json({ token: signAdminToken(resolvedUser), username: resolvedUser });
      return;
    }

    const store = readStore();
    if (!store.credential) {
      res.status(404).json({
        error: 'No admin password has been set yet. Please complete first-time admin setup.',
      });
      return;
    }

    const userMatch = safeCompareStrings(
      usernameInput.toLowerCase(),
      store.credential.username.toLowerCase()
    );
    const attemptHash = hashPassword(passwordInput, store.credential.salt);
    const passMatch = safeCompareHex(attemptHash, store.credential.passwordHash);

    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    res.json({
      token: signAdminToken(store.credential.username),
      username: store.credential.username,
    });
  });

  router.get('/ledger', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    const sorted = [...store.ledger].sort((a, b) => {
      const dCmp = b.date.localeCompare(a.date);
      return dCmp !== 0 ? dCmp : b.createdAtMs - a.createdAtMs;
    });
    res.json({ entries: sorted });
  });

  router.post('/ledger', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const date = sanitizeText(body?.date, 20);
    const type = body?.type === 'return' ? 'return' : body?.type === 'sale' ? 'sale' : null;
    const orderRef = sanitizeText(body?.orderRef, 64) || `TXN-${Date.now().toString().slice(-6)}`;
    const customerName = sanitizeText(body?.customerName, 140);
    const bookTitle = sanitizeText(body?.bookTitle, 180);
    const category = sanitizeText(body?.category, 100) || 'Cambridge Curriculum Books';
    const channelRaw = sanitizeText(body?.channel, 40);
    const channel = VALID_CHANNELS.has(channelRaw)
      ? (channelRaw as SalesLedgerEntry['channel'])
      : 'Online Store';
    const notes = sanitizeText(body?.notes, 300);

    const quantity = Number(body?.quantity);
    const grossAmountPkr = Number(body?.grossAmountPkr);
    const costAmountPkr = Number(body?.costAmountPkr);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Please select a valid date (YYYY-MM-DD).' });
      return;
    }
    if (!type) {
      res.status(400).json({ error: 'Transaction type must be sale or return.' });
      return;
    }
    if (customerName.length < 2) {
      res.status(400).json({ error: 'Customer or school name must be at least 2 characters.' });
      return;
    }
    if (bookTitle.length < 2) {
      res.status(400).json({ error: 'Book title or summary must be at least 2 characters.' });
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 100000) {
      res.status(400).json({ error: 'Quantity must be between 1 and 100,000.' });
      return;
    }
    if (!Number.isFinite(grossAmountPkr) || grossAmountPkr <= 0 || grossAmountPkr > 100000000) {
      res.status(400).json({ error: 'Gross amount must be a positive PKR figure.' });
      return;
    }
    if (!Number.isFinite(costAmountPkr) || costAmountPkr < 0 || costAmountPkr > 100000000) {
      res.status(400).json({ error: 'Wholesale cost amount must be 0 or greater.' });
      return;
    }

    const entry: SalesLedgerEntry = {
      id: `led_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      date,
      type,
      orderRef,
      customerName,
      bookTitle,
      category,
      quantity: Math.round(quantity),
      grossAmountPkr: Math.round(grossAmountPkr),
      costAmountPkr: Math.round(costAmountPkr),
      channel,
      ...(notes ? { notes } : {}),
      createdAtMs: Date.now(),
    };

    const store = readStore();
    store.ledger.unshift(entry);
    writeStore(store);

    res.status(201).json({ entry });
  });

  router.post(
    '/ledger/seed-baseline',
    requireAdminAuth,
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      if (store.ledger.length > 0) {
        res.status(409).json({
          error: 'Ledger already contains transactions. Clear or add new entries individually.',
        });
        return;
      }
      store.ledger = buildBaselineLedgerEntries();
      writeStore(store);
      res.status(201).json({ entries: store.ledger });
    }
  );

  router.delete('/ledger/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 100);
    if (!/^[a-zA-Z0-9_-]{3,100}$/.test(id)) {
      res.status(400).json({ error: 'Invalid transaction ID.' });
      return;
    }

    const store = readStore();
    const nextLedger = store.ledger.filter((item) => item.id !== id);
    if (nextLedger.length === store.ledger.length) {
      res.status(404).json({ error: 'Ledger entry not found.' });
      return;
    }
    store.ledger = nextLedger;
    writeStore(store);
    res.json({ deletedId: id });
  });

  router.post(
    '/catalog/upload-image',
    express.json({ limit: '2mb' }),
    requireAdminAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as { itemId?: unknown; dataUrl?: unknown };
      const itemId = sanitizeText(body?.itemId, 80);
      const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl.trim() : '';

      const storeForUpload = readStore();
      const isCustomItem = (storeForUpload.customCatalogItems ?? []).some((c) => c.id === itemId);
      if (
        itemId !== 'new-item' &&
        itemId !== 'promo-popup' &&
        itemId !== 'partner-logo' &&
        !VALID_CATALOG_IDS.has(itemId) &&
        !isCustomItem
      ) {
        res.status(400).json({ error: 'Unknown book or stationery item ID.' });
        return;
      }

      const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Please upload a valid JPG, PNG, or WebP image file.' });
        return;
      }

      const declaredType = match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 1_500_000) {
        res.status(400).json({ error: 'Image file must be under 1.5 MB.' });
        return;
      }

      // Magic-byte verification to ensure genuine image content
      const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng =
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      let ext: 'jpg' | 'png' | 'webp' | null = null;
      if ((declaredType === 'jpeg' || declaredType === 'jpg') && isJpeg) ext = 'jpg';
      else if (declaredType === 'png' && isPng) ext = 'png';
      else if (declaredType === 'webp' && isWebp) ext = 'webp';

      if (!ext) {
        res.status(400).json({ error: 'Image file header does not match JPG, PNG, or WebP format.' });
        return;
      }

      ensureUploadsDir();
      const safeSlug = itemId.replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = `book_${safeSlug}_${Date.now()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ imageUrl: `/api/catalog/uploads/${filename}` });
    }
  );

  router.post('/catalog', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const title = sanitizeText(body?.title, 220);
    const author = sanitizeText(body?.author, 180);
    const categoryRaw = sanitizeText(body?.category, 100) as BookCategory;
    const studyLevelRaw = sanitizeText(body?.studyLevel, 30) as StudyLevel;
    const stationeryGroupRaw = sanitizeText(body?.stationeryGroup, 60) as StationeryGroup;
    const publisher = sanitizeText(body?.publisher, 140) || 'Naimal Verified Supply';
    const edition = sanitizeText(body?.edition, 100) || '2026 Edition';
    const isbn =
      sanitizeText(body?.isbn, 60) || `NB-${Date.now().toString().slice(-6)}`;
    const synopsis =
      sanitizeText(body?.synopsis, 1500) ||
      `${title} — available from Naimal Book Shop with nationwide Cash on Delivery and institutional bulk pricing.`;
    const availability =
      body?.availability === 'Bulk Available' || body?.availability === 'On Order'
        ? body.availability
        : 'In Stock';

    if (title.length < 2) {
      res.status(400).json({ error: 'Please enter a valid book or stationery title (min 2 chars).' });
      return;
    }
    if (author.length < 1) {
      res.status(400).json({ error: 'Please enter an author, brand, or subtitle.' });
      return;
    }
    if (!VALID_BOOK_CATEGORIES.has(categoryRaw)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    const studyLevel: StudyLevel = VALID_STUDY_LEVELS.has(studyLevelRaw)
      ? studyLevelRaw
      : categoryRaw === 'Office & Corporate Stationery'
        ? 'stationery'
        : 'university';

    const priceNum = Number(body?.pricePkr);
    if (!Number.isFinite(priceNum) || priceNum < 1 || priceNum > 500_000) {
      res.status(400).json({ error: 'Selling price must be between Rs. 1 and Rs. 500,000.' });
      return;
    }

    let originalPricePkr: number | undefined;
    if (body?.originalPricePkr !== undefined && body?.originalPricePkr !== null && body?.originalPricePkr !== '') {
      const origNum = Number(body.originalPricePkr);
      if (!Number.isFinite(origNum) || origNum < 1 || origNum > 500_000) {
        res.status(400).json({ error: 'Original MRP must be between Rs. 1 and Rs. 500,000.' });
        return;
      }
      originalPricePkr = Math.round(origNum);
    }

    let coverImage: string | undefined;
    if (typeof body?.coverImage === 'string' && body.coverImage.trim()) {
      const trimmedCover = body.coverImage.trim().slice(0, 400);
      const isAllowedLocal =
        trimmedCover.startsWith('/assets/') || trimmedCover.startsWith('/api/catalog/uploads/');
      let isAllowedHttps = false;
      if (trimmedCover.startsWith('https://')) {
        try {
          const parsed = new URL(trimmedCover);
          isAllowedHttps = parsed.protocol === 'https:';
        } catch {
          isAllowedHttps = false;
        }
      }
      if (!isAllowedLocal && !isAllowedHttps) {
        res.status(400).json({
          error: 'Cover image must be an uploaded photo, /assets/... path, or https:// link.',
        });
        return;
      }
      coverImage = trimmedCover;
    }

    const prefix = studyLevel === 'stationery' ? 'stn' : 'bk';
    const newItem: BookItem = {
      id: `${prefix}_custom_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      title,
      author,
      category: studyLevel === 'stationery' ? 'Office & Corporate Stationery' : categoryRaw,
      studyLevel,
      ...(studyLevel === 'stationery'
        ? {
            stationeryGroup: VALID_STATIONERY_GROUPS.has(stationeryGroupRaw)
              ? stationeryGroupRaw
              : 'Writing & Desk',
          }
        : {}),
      publisher,
      isbn,
      edition,
      pages: studyLevel === 'stationery' ? 1 : 320,
      binding: studyLevel === 'stationery' ? 'Hardcover' : 'Paperback',
      pricePkr: Math.round(priceNum),
      ...(originalPricePkr ? { originalPricePkr } : {}),
      rating: 4.9,
      reviewCount: 1,
      availability,
      featured: true,
      isNewArrival: true,
      ...(coverImage ? { coverImage } : {}),
      synopsis,
      coverPalette: COVER_PALETTE_PRESETS[studyLevel] ?? COVER_PALETTE_PRESETS.university,
    };

    const store = readStore();
    const customItems = [newItem, ...(store.customCatalogItems ?? [])];
    store.customCatalogItems = customItems;
    writeStore(store);

    res.status(201).json({
      item: newItem,
      overrides: store.catalogOverrides ?? {},
      customItems,
      removedIds: store.removedCatalogIds ?? [],
    });
  });

  router.put('/catalog/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    const store = readStore();
    const customItems = store.customCatalogItems ?? [];
    const isCustomItem = customItems.some((c) => c.id === id);

    if (!VALID_CATALOG_IDS.has(id) && !isCustomItem) {
      res.status(404).json({ error: 'Book or stationery item not found.' });
      return;
    }

    const body = req.body as {
      title?: unknown;
      author?: unknown;
      publisher?: unknown;
      edition?: unknown;
      isbn?: unknown;
      synopsis?: unknown;
      availability?: unknown;
      pricePkr?: unknown;
      originalPricePkr?: unknown;
      coverImage?: unknown;
    };

    const nextTitle =
      typeof body?.title === 'string' ? sanitizeText(body.title, 220) : undefined;
    if (nextTitle !== undefined && nextTitle.length < 2) {
      res.status(400).json({ error: 'Book or item title must be at least 2 characters.' });
      return;
    }

    const nextAuthor =
      typeof body?.author === 'string' ? sanitizeText(body.author, 180) : undefined;
    if (nextAuthor !== undefined && nextAuthor.length < 1) {
      res.status(400).json({ error: 'Author or subtitle cannot be empty.' });
      return;
    }

    const nextPublisher =
      typeof body?.publisher === 'string' ? sanitizeText(body.publisher, 140) : undefined;
    const nextEdition =
      typeof body?.edition === 'string' ? sanitizeText(body.edition, 100) : undefined;
    const nextIsbn = typeof body?.isbn === 'string' ? sanitizeText(body.isbn, 60) : undefined;
    const nextSynopsis =
      typeof body?.synopsis === 'string' ? sanitizeText(body.synopsis, 1500) : undefined;
    const nextAvailability =
      body?.availability === 'In Stock' ||
      body?.availability === 'Bulk Available' ||
      body?.availability === 'On Order'
        ? body.availability
        : undefined;

    const nextPrice = Number(body?.pricePkr);
    if (!Number.isFinite(nextPrice) || nextPrice < 1 || nextPrice > 500_000) {
      res.status(400).json({ error: 'Selling price must be between Rs. 1 and Rs. 500,000.' });
      return;
    }

    let nextOriginal: number | null | undefined;
    if (body?.originalPricePkr === null || body?.originalPricePkr === '') {
      nextOriginal = null;
    } else if (body?.originalPricePkr !== undefined) {
      const origNum = Number(body.originalPricePkr);
      if (!Number.isFinite(origNum) || origNum < 1 || origNum > 500_000) {
        res.status(400).json({ error: 'Original MRP price must be between Rs. 1 and Rs. 500,000.' });
        return;
      }
      nextOriginal = Math.round(origNum);
    }

    let nextCover: string | null | undefined;
    if (body?.coverImage === null || body?.coverImage === '') {
      nextCover = null;
    } else if (typeof body?.coverImage === 'string') {
      const trimmedCover = body.coverImage.trim().slice(0, 400);
      const isAllowedLocal =
        trimmedCover.startsWith('/assets/') || trimmedCover.startsWith('/api/catalog/uploads/');
      let isAllowedHttps = false;
      if (trimmedCover.startsWith('https://')) {
        try {
          const parsed = new URL(trimmedCover);
          isAllowedHttps = parsed.protocol === 'https:';
        } catch {
          isAllowedHttps = false;
        }
      }
      if (!isAllowedLocal && !isAllowedHttps) {
        res.status(400).json({
          error: 'Cover image must be an uploaded photo, /assets/... path, or https:// link.',
        });
        return;
      }
      nextCover = trimmedCover;
    }

    const overrides = store.catalogOverrides ?? {};
    overrides[id] = {
      ...(overrides[id] ?? {}),
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      ...(nextAuthor !== undefined ? { author: nextAuthor } : {}),
      ...(nextPublisher !== undefined && nextPublisher.length > 0 ? { publisher: nextPublisher } : {}),
      ...(nextEdition !== undefined && nextEdition.length > 0 ? { edition: nextEdition } : {}),
      ...(nextIsbn !== undefined && nextIsbn.length > 0 ? { isbn: nextIsbn } : {}),
      ...(nextSynopsis !== undefined && nextSynopsis.length > 0 ? { synopsis: nextSynopsis } : {}),
      ...(nextAvailability !== undefined ? { availability: nextAvailability } : {}),
      pricePkr: Math.round(nextPrice),
      ...(nextOriginal !== undefined ? { originalPricePkr: nextOriginal } : {}),
      ...(nextCover !== undefined ? { coverImage: nextCover } : {}),
      updatedAtMs: Date.now(),
    };
    store.catalogOverrides = overrides;
    writeStore(store);

    res.json({
      id,
      override: overrides[id],
      overrides,
      customItems,
      removedIds: store.removedCatalogIds ?? [],
    });
  });

  router.delete('/catalog/item/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    const store = readStore();
    const customItems = store.customCatalogItems ?? [];
    const isCustom = customItems.some((c) => c.id === id);

    if (!VALID_CATALOG_IDS.has(id) && !isCustom) {
      res.status(404).json({ error: 'Book or stationery item not found.' });
      return;
    }

    if (isCustom) {
      store.customCatalogItems = customItems.filter((c) => c.id !== id);
      if (store.catalogOverrides && store.catalogOverrides[id]) {
        delete store.catalogOverrides[id];
      }
    } else {
      const removed = new Set(store.removedCatalogIds ?? []);
      removed.add(id);
      store.removedCatalogIds = Array.from(removed);
    }

    writeStore(store);
    res.json({
      removedId: id,
      overrides: store.catalogOverrides ?? {},
      customItems: store.customCatalogItems ?? [],
      removedIds: store.removedCatalogIds ?? [],
    });
  });

  router.post(
    '/catalog/item/:id/restore',
    requireAdminAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const id = sanitizeText(req.params?.id, 80);
      if (!VALID_CATALOG_IDS.has(id)) {
        res.status(404).json({ error: 'Built-in catalog item not found.' });
        return;
      }
      const store = readStore();
      store.removedCatalogIds = (store.removedCatalogIds ?? []).filter((x) => x !== id);
      writeStore(store);

      res.json({
        restoredId: id,
        overrides: store.catalogOverrides ?? {},
        customItems: store.customCatalogItems ?? [],
        removedIds: store.removedCatalogIds ?? [],
      });
    }
  );

  router.delete('/catalog/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    if (!VALID_CATALOG_IDS.has(id)) {
      res.status(404).json({ error: 'Built-in catalog item not found.' });
      return;
    }
    const store = readStore();
    if (store.catalogOverrides && store.catalogOverrides[id]) {
      delete store.catalogOverrides[id];
      writeStore(store);
    }
    res.json({
      resetId: id,
      overrides: store.catalogOverrides ?? {},
      customItems: store.customCatalogItems ?? [],
      removedIds: store.removedCatalogIds ?? [],
    });
  });

  router.get('/promo-popup', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ promoPopup: readPromoPopupConfig() });
  });

  router.put('/promo-popup', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const enabled = typeof body?.enabled === 'boolean' ? body.enabled : true;
    const badgeText = sanitizeText(body?.badgeText, 80) || 'SPECIAL OFFER';
    const title = sanitizeText(body?.title, 160);
    const subtitle = sanitizeText(body?.subtitle, 600);
    const discountCode = sanitizeText(body?.discountCode, 40);
    const ctaLabel = sanitizeText(body?.ctaLabel, 50) || 'Shop Now';
    const targetPageRaw = sanitizeText(body?.targetPage, 30) as Exclude<StorePage, 'admin'>;
    const accentThemeRaw = sanitizeText(body?.accentTheme, 20) as PromoTheme;
    const showFrequency =
      body?.showFrequency === 'every_visit' ? 'every_visit' : 'once_per_session';

    if (title.length < 2) {
      res.status(400).json({ error: 'Popup headline must be at least 2 characters.' });
      return;
    }
    if (ctaLabel.length < 2) {
      res.status(400).json({ error: 'Action button label must be at least 2 characters.' });
      return;
    }

    const targetPage = VALID_PROMO_TARGET_PAGES.has(targetPageRaw) ? targetPageRaw : 'home';
    const accentTheme = VALID_PROMO_THEMES.has(accentThemeRaw) ? accentThemeRaw : 'royal';

    let imageUrl: string | undefined;
    if (typeof body?.imageUrl === 'string' && body.imageUrl.trim()) {
      const trimmed = body.imageUrl.trim().slice(0, 400);
      const isAllowedLocal =
        trimmed.startsWith('/assets/') || trimmed.startsWith('/api/catalog/uploads/');
      let isAllowedHttps = false;
      if (trimmed.startsWith('https://')) {
        try {
          const parsed = new URL(trimmed);
          isAllowedHttps = parsed.protocol === 'https:';
        } catch {
          isAllowedHttps = false;
        }
      }
      if (!isAllowedLocal && !isAllowedHttps) {
        res.status(400).json({
          error: 'Offer image must be an uploaded photo, /assets/... path, or https:// link.',
        });
        return;
      }
      imageUrl = trimmed;
    }

    const nextConfig: PromoPopupConfig = {
      enabled,
      badgeText,
      title,
      subtitle,
      ...(discountCode ? { discountCode } : {}),
      ctaLabel,
      targetPage,
      accentTheme,
      ...(imageUrl ? { imageUrl } : {}),
      showFrequency,
      updatedAtMs: Date.now(),
    };

    const store = readStore();
    store.promoPopup = nextConfig;
    writeStore(store);

    res.json({ promoPopup: nextConfig });
  });

  // ── Partner Institutions & Logos Management ──
  router.get('/partners', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ partners: readPartners() });
  });

  router.post('/partners', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const name = sanitizeText(body?.name, 120);
    const shortCode = (sanitizeText(body?.shortCode, 12) || name.slice(0, 4)).toUpperCase();
    const location = sanitizeText(body?.location, 100) || 'Karachi, Pakistan';
    const scope = sanitizeText(body?.scope, 140) || 'Academic & Institutional Book Supply';
    const crestStyleRaw = sanitizeText(body?.crestStyle, 24) as PartnerCrestStyle;
    const crestStyle: PartnerCrestStyle = VALID_CREST_STYLES.has(crestStyleRaw)
      ? crestStyleRaw
      : 'shield';
    const isBulkCta = Boolean(body?.isBulkCta);
    const defaultPalette = { bg: '#0b1f44', ring: '#facc15', accent: '#1d4ed8', text: '#ffffff' };
    const palette = sanitizePalette(body?.palette, defaultPalette);

    if (name.length < 2) {
      res.status(400).json({ error: 'Partner name must be at least 2 characters.' });
      return;
    }

    let logoImage: string | undefined;
    if (body?.logoImage !== undefined && body?.logoImage !== null && body?.logoImage !== '') {
      const validated = validateAllowedImageUrl(body.logoImage);
      if (validated === 'invalid') {
        res.status(400).json({
          error: 'Partner logo must be an uploaded photo, /assets/... path, or https:// link.',
        });
        return;
      }
      if (validated) logoImage = validated;
    }

    const newPartner: ClientPartner = {
      id: `prt_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      name,
      shortCode,
      location,
      scope,
      crestStyle,
      palette,
      ...(logoImage ? { logoImage } : {}),
      ...(isBulkCta ? { isBulkCta: true } : {}),
    };

    const store = readStore();
    const current = Array.isArray(store.partners) ? [...store.partners] : [...DEFAULT_PARTNERS];
    // Keep "And Many More Institutions" CTA tile at the end when adding new partners
    const ctaIdx = current.findIndex((p) => p.isBulkCta || p.id === 'and-more');
    if (ctaIdx >= 0 && !newPartner.isBulkCta) {
      current.splice(ctaIdx, 0, newPartner);
    } else {
      current.push(newPartner);
    }
    store.partners = current;
    writeStore(store);

    res.status(201).json({ partner: newPartner, partners: current });
  });

  router.put('/partners/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    const store = readStore();
    const current = Array.isArray(store.partners) ? [...store.partners] : [...DEFAULT_PARTNERS];
    const idx = current.findIndex((p) => p.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Partner institution not found.' });
      return;
    }

    const existing = current[idx];
    const body = req.body as Record<string, unknown>;
    const name =
      typeof body?.name === 'string' ? sanitizeText(body.name, 120) : existing.name;
    if (name.length < 2) {
      res.status(400).json({ error: 'Partner name must be at least 2 characters.' });
      return;
    }

    const shortCode =
      typeof body?.shortCode === 'string' && sanitizeText(body.shortCode, 12)
        ? sanitizeText(body.shortCode, 12).toUpperCase()
        : existing.shortCode;
    const location =
      typeof body?.location === 'string' ? sanitizeText(body.location, 100) || existing.location : existing.location;
    const scope =
      typeof body?.scope === 'string' ? sanitizeText(body.scope, 140) || existing.scope : existing.scope;
    const crestStyleRaw = sanitizeText(body?.crestStyle, 24) as PartnerCrestStyle;
    const crestStyle = VALID_CREST_STYLES.has(crestStyleRaw) ? crestStyleRaw : existing.crestStyle;
    const palette = sanitizePalette(body?.palette, existing.palette);

    let nextLogo: string | undefined = existing.logoImage;
    if (body?.logoImage !== undefined) {
      const validated = validateAllowedImageUrl(body.logoImage);
      if (validated === 'invalid') {
        res.status(400).json({
          error: 'Partner logo must be an uploaded photo, /assets/... path, or https:// link.',
        });
        return;
      }
      nextLogo = validated ?? undefined;
    }

    const updated: ClientPartner = {
      ...existing,
      name,
      shortCode,
      location,
      scope,
      crestStyle,
      palette,
      ...(nextLogo ? { logoImage: nextLogo } : {}),
    };
    if (!nextLogo) {
      delete updated.logoImage;
    }

    current[idx] = updated;
    store.partners = current;
    writeStore(store);

    res.json({ partner: updated, partners: current });
  });

  router.delete('/partners/:id', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    const store = readStore();
    const current = Array.isArray(store.partners) ? [...store.partners] : [...DEFAULT_PARTNERS];
    const next = current.filter((p) => p.id !== id);
    if (next.length === current.length) {
      res.status(404).json({ error: 'Partner institution not found.' });
      return;
    }
    store.partners = next;
    writeStore(store);
    res.json({ removedId: id, partners: next });
  });

  router.post('/partners/reset', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    store.partners = DEFAULT_PARTNERS.map((p) => ({ ...p, palette: { ...p.palette } }));
    writeStore(store);
    res.json({ partners: store.partners });
  });

  // ── Flash Sale / Deal of the Week Settings ──
  router.get('/flash-sale', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ flashSale: readFlashSaleConfig() });
  });

  router.put('/flash-sale', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const enabled = Boolean(body?.enabled);
    const badgeText = sanitizeText(body?.badgeText, 80) || DEFAULT_FLASH_SALE.badgeText;
    const title = sanitizeText(body?.title, 160);
    const subtitle = sanitizeText(body?.subtitle, 320);
    const discountLabel = sanitizeText(body?.discountLabel, 40) || 'LIMITED OFFER';
    const rawEndDate = sanitizeText(body?.endDateIso, 60);
    const parsedEnd = Date.parse(rawEndDate);

    if (title.length < 3) {
      res.status(400).json({ error: 'Headline must be at least 3 characters.' });
      return;
    }
    if (!Number.isFinite(parsedEnd)) {
      res.status(400).json({ error: 'Please select a valid countdown end date and time.' });
      return;
    }

    const rawIds = Array.isArray(body?.bookIds) ? body.bookIds : [];
    const uniqueIds: string[] = [];
    for (const rawId of rawIds) {
      if (typeof rawId === 'string') {
        const cleanId = sanitizeText(rawId, 80);
        if (cleanId && !uniqueIds.includes(cleanId)) {
          uniqueIds.push(cleanId);
        }
      }
      if (uniqueIds.length >= 6) break;
    }

    const nextConfig: FlashSaleConfig = {
      enabled,
      badgeText,
      title,
      subtitle,
      discountLabel,
      endDateIso: new Date(parsedEnd).toISOString(),
      bookIds: uniqueIds.length > 0 ? uniqueIds : DEFAULT_FLASH_SALE.bookIds,
      updatedAtMs: Date.now(),
    };

    const store = readStore();
    store.flashSale = nextConfig;
    writeStore(store);

    res.json({ flashSale: nextConfig });
  });

  // ── Storefront Promos (Top Marquee, Combo Deals & Grade Bundles) ──
  router.get('/storefront-promos', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ storefrontPromos: readStorefrontPromosConfig() });
  });

  router.put('/storefront-promos', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<StorefrontPromosConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid storefront promos payload.' });
      return;
    }
    const normalized = normalizeStorefrontPromos({
      marquee: body.marquee,
      combos: body.combos,
      gradeBundles: body.gradeBundles,
      updatedAtMs: Date.now(),
    });
    const store = readStore();
    store.storefrontPromos = normalized;
    writeStore(store);
    res.json({ storefrontPromos: normalized });
  });

  router.post(
    '/storefront-promos/reset',
    requireAdminAuth,
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const resetCopy: StorefrontPromosConfig = {
        marquee: {
          ...DEFAULT_STOREFRONT_PROMOS.marquee,
          items: DEFAULT_STOREFRONT_PROMOS.marquee.items.map((item) => ({ ...item })),
        },
        combos: DEFAULT_STOREFRONT_PROMOS.combos.map((c) => ({
          ...c,
          bookIds: [...c.bookIds],
        })),
        gradeBundles: DEFAULT_STOREFRONT_PROMOS.gradeBundles.map((g) => ({
          ...g,
          itemIds: [...g.itemIds],
        })),
        updatedAtMs: Date.now(),
      };
      store.storefrontPromos = resetCopy;
      writeStore(store);
      res.json({ storefrontPromos: resetCopy });
    }
  );

  return router;
}

export function createCatalogRouter() {
  const router = express.Router();

  router.get('/overrides', (_req: Request, res: Response) => {
    res.json(readCatalogSnapshot());
  });

  router.get('/promo-popup', (_req: Request, res: Response) => {
    res.json({ promoPopup: readPromoPopupConfig() });
  });

  router.get('/flash-sale', (_req: Request, res: Response) => {
    res.json({ flashSale: readFlashSaleConfig() });
  });

  router.get('/storefront-promos', (_req: Request, res: Response) => {
    res.json({ storefrontPromos: readStorefrontPromosConfig() });
  });

  router.get('/partners', (_req: Request, res: Response) => {
    res.json({ partners: readPartners() });
  });

  router.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = sanitizeText(req.params?.filename, 140);
    if (!/^book_[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid image filename.' });
      return;
    }

    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(targetPath);
  });

  return router;
}
