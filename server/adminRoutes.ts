/// <reference types="node" />
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_CATEGORIES, CATALOG_BOOKS } from '../src/data/catalog.ts';
import {
  ADMIN_ROLE_DEFINITIONS,
  isValidAdminRole,
  isValidStaffRole,
} from '../src/data/adminRoles.ts';
import { BUILT_IN_HEADER_IDS, DEFAULT_HEADER_NAV } from '../src/data/headerNav.ts';
import { DEFAULT_PARTNERS } from '../src/data/partners.ts';
import { DEFAULT_SOCIAL_LINKS, DEFAULT_TESTIMONIALS } from '../src/data/socialAndReviews.ts';
import { STATIONERY_ITEMS } from '../src/data/stationery.ts';
import { DEFAULT_STOREFRONT_PROMOS } from '../src/data/storefrontPromos.ts';
import type {
  AdminRole,
  BookCategory,
  BookItem,
  ClientPartner,
  ComboDealConfig,
  FlashSaleConfig,
  GradeBundleConfig,
  HeaderLevelAccentTone,
  HeaderNavConfig,
  HeaderNavLinkConfig,
  MarqueeItem,
  NewsletterSubscriber,
  PartnerCrestStyle,
  PromoPopupConfig,
  PromoTheme,
  SalesLedgerEntry,
  SocialLinkItem,
  SocialLinksConfig,
  SocialPlatform,
  StaffAccount,
  StaffRole,
  StationeryGroup,
  StorefrontPromosConfig,
  StorePage,
  StudyLevel,
  TestimonialItem,
  TestimonialsConfig,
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

interface StaffAccountStored {
  id: string;
  username: string; // normalized lowercase
  fullName: string;
  role: StaffRole;
  active: boolean;
  salt: string;
  passwordHash: string;
  tokenVersion: number;
  createdAt: string;
  updatedAt?: string;
}

function toPublicStaffAccount(record: StaffAccountStored): StaffAccount {
  return {
    id: record.id,
    username: record.username,
    fullName: record.fullName,
    role: record.role,
    active: record.active,
    createdAt: record.createdAt,
    ...(record.updatedAt ? { updatedAt: record.updatedAt } : {}),
  };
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
  staffAccounts?: StaffAccountStored[];
  ledger: SalesLedgerEntry[];
  catalogOverrides?: Record<string, CatalogItemOverride>;
  customCatalogItems?: BookItem[];
  removedCatalogIds?: string[];
  promoPopup?: PromoPopupConfig;
  flashSale?: FlashSaleConfig;
  storefrontPromos?: StorefrontPromosConfig;
  headerNav?: HeaderNavConfig;
  socialLinks?: SocialLinksConfig;
  testimonials?: TestimonialsConfig;
  newsletterSubscribers?: NewsletterSubscriber[];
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
  adminRole?: AdminRole;
  adminDisplayName?: string;
  adminStaffId?: string;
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
      staffAccounts: Array.isArray(parsed.staffAccounts)
        ? parsed.staffAccounts.filter(
            (s): s is StaffAccountStored =>
              Boolean(s) &&
              typeof s === 'object' &&
              typeof s.id === 'string' &&
              typeof s.username === 'string' &&
              typeof s.fullName === 'string' &&
              isValidStaffRole(s.role) &&
              typeof s.salt === 'string' &&
              typeof s.passwordHash === 'string'
          )
        : [],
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
      headerNav:
        parsed.headerNav && typeof parsed.headerNav === 'object'
          ? normalizeHeaderNav(parsed.headerNav)
          : undefined,
      socialLinks:
        parsed.socialLinks && typeof parsed.socialLinks === 'object'
          ? normalizeSocialLinks(parsed.socialLinks)
          : undefined,
      testimonials:
        parsed.testimonials && typeof parsed.testimonials === 'object'
          ? normalizeTestimonials(parsed.testimonials)
          : undefined,
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
        ? parsed.newsletterSubscribers.filter(
            (s): s is NewsletterSubscriber =>
              Boolean(s) && typeof s === 'object' && typeof s.id === 'string' && typeof s.email === 'string'
          )
        : [],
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

const VALID_HEADER_TONES = new Set<HeaderLevelAccentTone>(['royal', 'gold', 'emerald', 'navy']);

function sanitizeSlugId(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function normalizeHeaderNav(raw: Partial<HeaderNavConfig>): HeaderNavConfig {
  const defaultById = new Map(DEFAULT_HEADER_NAV.items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const normalized: HeaderNavLinkConfig[] = [];

  if (Array.isArray(raw.items)) {
    for (let idx = 0; idx < raw.items.length; idx += 1) {
      const entry = raw.items[idx];
      if (!entry || typeof entry !== 'object') continue;
      const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
      const isBuiltIn = BUILT_IN_HEADER_IDS.has(rawId);
      const id = isBuiltIn
        ? rawId
        : sanitizeSlugId(rawId, `lvl_${Date.now()}_${idx}`);
      if (seen.has(id)) continue;
      seen.add(id);

      const fallback = defaultById.get(id);
      const label = sanitizeText(entry.label, 40) || fallback?.label || '';
      if (label.length < 2) continue;
      const shortLabel =
        sanitizeText(entry.shortLabel, 24) || fallback?.shortLabel || label.slice(0, 18);
      const enabled = id === 'home' ? true : typeof entry.enabled === 'boolean' ? entry.enabled : true;

      if (isBuiltIn) {
        normalized.push({
          id,
          label,
          shortLabel,
          enabled,
          isCustom: false,
        });
      } else {
        const toneRaw = sanitizeText(entry.accentTone, 20) as HeaderLevelAccentTone;
        const accentTone: HeaderLevelAccentTone = VALID_HEADER_TONES.has(toneRaw)
          ? toneRaw
          : 'royal';
        const categories: BookCategory[] = [];
        if (Array.isArray(entry.categories)) {
          for (const cat of entry.categories) {
            if (typeof cat === 'string' && VALID_BOOK_CATEGORIES.has(cat as BookCategory)) {
              const typed = cat as BookCategory;
              if (!categories.includes(typed)) categories.push(typed);
            }
            if (categories.length >= 12) break;
          }
        }
        const bookIds: string[] = [];
        if (Array.isArray(entry.bookIds)) {
          for (const bid of entry.bookIds) {
            if (typeof bid === 'string') {
              const cleanBid = sanitizeText(bid, 80);
              if (cleanBid && !bookIds.includes(cleanBid)) bookIds.push(cleanBid);
            }
            if (bookIds.length >= 60) break;
          }
        }
        const kicker = sanitizeText(entry.kicker, 140);
        const description = sanitizeText(entry.description, 320);

        normalized.push({
          id: id.startsWith('lvl_') ? id : `lvl_${id}`,
          label,
          shortLabel,
          enabled,
          isCustom: true,
          accentTone,
          ...(kicker ? { kicker } : {}),
          ...(description ? { description } : {}),
          categories,
          bookIds,
        });
      }
      if (normalized.length >= 18) break;
    }
  }

  // Always guarantee every built-in page tab exists in config so admin never loses a core page
  for (const base of DEFAULT_HEADER_NAV.items) {
    if (!normalized.some((item) => item.id === base.id)) {
      normalized.push({ ...base });
    }
  }

  return {
    items: normalized,
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : 0,
  };
}

export function readHeaderNavConfig(): HeaderNavConfig {
  const store = readStore();
  if (store.headerNav && Array.isArray(store.headerNav.items) && store.headerNav.items.length > 0) {
    return store.headerNav;
  }
  return DEFAULT_HEADER_NAV;
}

const VALID_SOCIAL_PLATFORMS = new Set<SocialPlatform>([
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'whatsapp',
]);

function validateSocialUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  // If user pasted a share snippet like "Check out https://www.facebook.com/...", extract the URL
  const embeddedMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  const candidate = embeddedMatch ? embeddedMatch[0] : trimmed;
  try {
    const withProto = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    const parsed = new URL(withProto);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.includes('.')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function normalizeSocialLinks(
  raw: Partial<SocialLinksConfig>
): SocialLinksConfig {
  const byPlatform = new Map<SocialPlatform, SocialLinkItem>();
  for (const def of DEFAULT_SOCIAL_LINKS.items) {
    byPlatform.set(def.platform, { ...def });
  }
  if (Array.isArray(raw.items)) {
    for (const entry of raw.items) {
      if (!entry || typeof entry !== 'object') continue;
      const platform = sanitizeText(entry.platform, 20) as SocialPlatform;
      if (!VALID_SOCIAL_PLATFORMS.has(platform)) continue;
      const fallback = byPlatform.get(platform)!;
      const url = validateSocialUrl(entry.url);
      const handle = sanitizeText(entry.handle, 80) || fallback.handle;
      const label = sanitizeText(entry.label, 30) || fallback.label;
      // Show automatically when a valid URL is provided unless explicitly disabled later
      const enabled = Boolean(url) && (entry.enabled === undefined ? true : Boolean(entry.enabled));
      byPlatform.set(platform, {
        id: fallback.id,
        platform,
        label,
        handle,
        url,
        enabled,
      });
    }
  }
  return {
    items: DEFAULT_SOCIAL_LINKS.items.map((def) => byPlatform.get(def.platform) ?? { ...def }),
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : 0,
  };
}

export function readSocialLinksConfig(): SocialLinksConfig {
  const store = readStore();
  if (store.socialLinks && Array.isArray(store.socialLinks.items)) {
    return store.socialLinks;
  }
  return DEFAULT_SOCIAL_LINKS;
}

function normalizeTestimonials(raw: Partial<TestimonialsConfig>): TestimonialsConfig {
  const items: TestimonialItem[] = Array.isArray(raw.items)
    ? raw.items
        .filter((entry): entry is TestimonialItem => Boolean(entry) && typeof entry === 'object')
        .map((entry, idx) => {
          const name = sanitizeText(entry.name, 80);
          const quote = sanitizeText(entry.quote, 420);
          const role = sanitizeText(entry.role, 80) || 'Verified Customer';
          const location = sanitizeText(entry.location, 80) || 'Pakistan';
          const verifiedTag = sanitizeText(entry.verifiedTag, 40);
          const rawRating = Number(entry.rating);
          const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, Math.round(rawRating))) : 5;
          return {
            id: sanitizeText(entry.id, 60) || `rev_${Date.now()}_${idx}`,
            name,
            role,
            location,
            rating,
            quote,
            ...(verifiedTag ? { verifiedTag } : {}),
          };
        })
        .filter((item) => item.name.length >= 2 && item.quote.length >= 10)
        .slice(0, 12)
    : DEFAULT_TESTIMONIALS.items;

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
    headline: sanitizeText(raw.headline, 120) || DEFAULT_TESTIMONIALS.headline,
    subtitle: sanitizeText(raw.subtitle, 240) || DEFAULT_TESTIMONIALS.subtitle,
    items,
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : 0,
  };
}

export function readTestimonialsConfig(): TestimonialsConfig {
  const store = readStore();
  if (store.testimonials && Array.isArray(store.testimonials.items)) {
    return store.testimonials;
  }
  return DEFAULT_TESTIMONIALS;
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

interface TokenPayload {
  sub: string;
  role: AdminRole;
  staffId: string;
  displayName: string;
  tokenVersion: number;
  exp: number;
}

function signAdminToken(params: {
  username: string;
  role: AdminRole;
  staffId: string;
  displayName: string;
  tokenVersion?: number;
}): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: params.username,
      role: params.role,
      staffId: params.staffId,
      displayName: params.displayName,
      tokenVersion: params.tokenVersion ?? 1,
      exp: Date.now() + SESSION_TTL_MS,
    } satisfies TokenPayload),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): TokenPayload | null {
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
    ) as Omit<Partial<TokenPayload>, 'role'> & { role?: string };

    // Backward-compatible: treat legacy 'admin' token role as 'owner'
    const normalizedRole: AdminRole | null =
      decoded.role === 'admin'
        ? 'owner'
        : isValidAdminRole(decoded.role)
          ? decoded.role
          : null;

    if (!normalizedRole || !decoded.sub || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;

    return {
      sub: decoded.sub,
      role: normalizedRole,
      staffId: typeof decoded.staffId === 'string' && decoded.staffId ? decoded.staffId : 'owner',
      displayName:
        typeof decoded.displayName === 'string' && decoded.displayName
          ? decoded.displayName
          : normalizedRole === 'owner'
            ? 'Owner'
            : decoded.sub,
      tokenVersion: typeof decoded.tokenVersion === 'number' ? decoded.tokenVersion : 1,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign-in required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  // Enforce instant revocation for staff accounts when paused, deleted, or modified
  if (payload.staffId !== 'owner') {
    const store = readStore();
    const staff = (store.staffAccounts ?? []).find((s) => s.id === payload.staffId);
    if (!staff) {
      res.status(401).json({ error: 'This staff account has been removed by the owner.' });
      return;
    }
    if (!staff.active) {
      res.status(403).json({ error: 'This staff account has been paused by the owner.' });
      return;
    }
    if ((staff.tokenVersion || 1) !== payload.tokenVersion || staff.role !== payload.role) {
      res.status(401).json({ error: 'Your access permissions changed. Please sign in again.' });
      return;
    }
    req.adminUsername = staff.username;
    req.adminRole = staff.role;
    req.adminDisplayName = staff.fullName;
    req.adminStaffId = staff.id;
    next();
    return;
  }

  req.adminUsername = payload.sub;
  req.adminRole = 'owner';
  req.adminDisplayName = payload.displayName || 'Owner';
  req.adminStaffId = 'owner';
  next();
}

function requireRole(...allowedRoles: AdminRole[]) {
  const allowed = new Set<AdminRole>(allowedRoles);
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const role = req.adminRole;
    if (!role || !allowed.has(role)) {
      const roleLabel = role ? ADMIN_ROLE_DEFINITIONS[role]?.shortLabel ?? role : 'Unknown';
      res.status(403).json({
        error: `Access restricted: your ${roleLabel} account does not have permission for this action.`,
      });
      return;
    }
    next();
  };
}

function getConfiguredOwnerUsername(store: AdminStoreData): string {
  const envUsername = process.env.ADMIN_USERNAME?.trim();
  if (envUsername) return envUsername;
  return store.credential?.username || DEFAULT_ADMIN_USERNAME;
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
    const activeStaffCount = (store.staffAccounts ?? []).filter((s) => s.active).length;

    if (envPassword) {
      res.json({
        configured: true,
        envManaged: true,
        defaultUsername: envUsername,
        hasStaff: activeStaffCount > 0,
      });
      return;
    }

    res.json({
      configured: Boolean(store.credential),
      envManaged: false,
      defaultUsername: store.credential?.username || DEFAULT_ADMIN_USERNAME,
      hasStaff: activeStaffCount > 0,
    });
  });

  router.get('/auth/me', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      username: req.adminUsername,
      role: req.adminRole ?? 'owner',
      displayName: req.adminDisplayName ?? 'Owner',
      staffId: req.adminStaffId ?? 'owner',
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
        error: 'Owner password has already been claimed. Please sign in with your password.',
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

    const token = signAdminToken({
      username,
      role: 'owner',
      staffId: 'owner',
      displayName: 'Owner',
    });
    res.status(201).json({ token, username, role: 'owner', displayName: 'Owner' });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const body = req.body as { username?: unknown; password?: unknown };
    const usernameInput = sanitizeText(body?.username, 120);
    const passwordInput = typeof body?.password === 'string' ? body.password : '';

    if (!usernameInput || !passwordInput) {
      res.status(400).json({ error: 'Please enter both username/email and password.' });
      return;
    }

    const normalizedInput = usernameInput.toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    const envUsername = process.env.ADMIN_USERNAME?.trim();
    const store = readStore();

    // 1. Check Owner credentials first
    if (envPassword) {
      const validOwnerUser = envUsername
        ? safeCompareStrings(normalizedInput, envUsername.toLowerCase())
        : safeCompareStrings(normalizedInput, DEFAULT_ADMIN_USERNAME.toLowerCase()) ||
          safeCompareStrings(normalizedInput, 'admin');

      if (validOwnerUser) {
        const validPass = safeCompareStrings(passwordInput, envPassword);
        if (!validPass) {
          res.status(401).json({ error: 'Invalid username or password.' });
          return;
        }
        const resolvedUser = envUsername || usernameInput;
        res.json({
          token: signAdminToken({
            username: resolvedUser,
            role: 'owner',
            staffId: 'owner',
            displayName: 'Owner',
          }),
          username: resolvedUser,
          role: 'owner',
          displayName: 'Owner',
        });
        return;
      }
    } else if (store.credential) {
      const ownerUserMatch = safeCompareStrings(
        normalizedInput,
        store.credential.username.toLowerCase()
      );
      if (ownerUserMatch) {
        const attemptHash = hashPassword(passwordInput, store.credential.salt);
        const passMatch = safeCompareHex(attemptHash, store.credential.passwordHash);
        if (!passMatch) {
          res.status(401).json({ error: 'Invalid username or password.' });
          return;
        }
        res.json({
          token: signAdminToken({
            username: store.credential.username,
            role: 'owner',
            staffId: 'owner',
            displayName: 'Owner',
          }),
          username: store.credential.username,
          role: 'owner',
          displayName: 'Owner',
        });
        return;
      }
    }

    // 2. Check Department Staff accounts (Finance, Procurement, Sales)
    const staff = (store.staffAccounts ?? []).find((s) =>
      safeCompareStrings(normalizedInput, s.username.toLowerCase())
    );
    if (staff) {
      const attemptHash = hashPassword(passwordInput, staff.salt);
      const passMatch = safeCompareHex(attemptHash, staff.passwordHash);
      if (!passMatch) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      if (!staff.active) {
        res.status(403).json({
          error: 'This staff account is currently paused. Please contact the Owner.',
        });
        return;
      }
      res.json({
        token: signAdminToken({
          username: staff.username,
          role: staff.role,
          staffId: staff.id,
          displayName: staff.fullName,
          tokenVersion: staff.tokenVersion || 1,
        }),
        username: staff.username,
        role: staff.role,
        displayName: staff.fullName,
      });
      return;
    }

    if (!envPassword && !store.credential) {
      res.status(404).json({
        error: 'No owner password has been set yet. Please complete first-time setup.',
      });
      return;
    }

    res.status(401).json({ error: 'Invalid username or password.' });
  });

  // ── Team & Department Access Management (Owner Only) ──
  router.get(
    '/staff',
    requireAdminAuth,
    requireRole('owner'),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const accounts = (store.staffAccounts ?? []).map(toPublicStaffAccount);
      res.json({ staff: accounts });
    }
  );

  router.post(
    '/staff',
    requireAdminAuth,
    requireRole('owner'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const fullName = sanitizeText(body?.fullName, 100);
      const rawUsername = sanitizeText(body?.username, 120).toLowerCase();
      const roleRaw = sanitizeText(body?.role, 30);
      const password = typeof body?.password === 'string' ? body.password : '';

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Please enter the staff member full name (min 2 chars).' });
        return;
      }
      if (rawUsername.length < 3 || !/^[a-z0-9._@+-]+$/.test(rawUsername)) {
        res.status(400).json({
          error: 'Enter a valid username or email (letters, numbers, dot, underscore, @).',
        });
        return;
      }
      if (!isValidStaffRole(roleRaw)) {
        res.status(400).json({
          error: 'Please choose a valid department: Finance, Procurement, or Sales.',
        });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }

      const store = readStore();
      const ownerUsername = getConfiguredOwnerUsername(store).toLowerCase();
      if (rawUsername === ownerUsername || rawUsername === 'admin') {
        res.status(409).json({ error: 'That username is reserved for the Owner account.' });
        return;
      }

      const current = store.staffAccounts ?? [];
      if (current.some((s) => s.username.toLowerCase() === rawUsername)) {
        res.status(409).json({ error: 'A team member with this username or email already exists.' });
        return;
      }
      if (current.length >= 50) {
        res.status(400).json({ error: 'Maximum of 50 staff accounts reached.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      const nowIso = new Date().toISOString();

      const created: StaffAccountStored = {
        id: `stf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        username: rawUsername,
        fullName,
        role: roleRaw,
        active: true,
        salt,
        passwordHash,
        tokenVersion: 1,
        createdAt: nowIso,
      };

      store.staffAccounts = [created, ...current];
      writeStore(store);

      res.status(201).json({
        member: toPublicStaffAccount(created),
        staff: store.staffAccounts.map(toPublicStaffAccount),
      });
    }
  );

  router.put(
    '/staff/:id',
    requireAdminAuth,
    requireRole('owner'),
    (req: AuthenticatedRequest, res: Response) => {
      const id = sanitizeText(req.params?.id, 80);
      const body = req.body as Record<string, unknown>;
      const store = readStore();
      const current = store.staffAccounts ?? [];
      const idx = current.findIndex((s) => s.id === id);
      if (idx < 0) {
        res.status(404).json({ error: 'Staff member not found.' });
        return;
      }

      const existing = current[idx];
      let nextFullName = existing.fullName;
      let nextRole = existing.role;
      let nextActive = existing.active;
      let nextSalt = existing.salt;
      let nextHash = existing.passwordHash;
      let shouldBumpToken = false;

      if (typeof body?.fullName === 'string') {
        const cleaned = sanitizeText(body.fullName, 100);
        if (cleaned.length < 2) {
          res.status(400).json({ error: 'Full name must be at least 2 characters.' });
          return;
        }
        nextFullName = cleaned;
      }

      if (body?.role !== undefined) {
        const roleRaw = sanitizeText(body.role, 30);
        if (!isValidStaffRole(roleRaw)) {
          res.status(400).json({ error: 'Department must be Finance, Procurement, or Sales.' });
          return;
        }
        if (roleRaw !== existing.role) {
          nextRole = roleRaw;
          shouldBumpToken = true;
        }
      }

      if (typeof body?.active === 'boolean' && body.active !== existing.active) {
        nextActive = body.active;
        shouldBumpToken = true;
      }

      if (typeof body?.newPassword === 'string' && body.newPassword.length > 0) {
        if (body.newPassword.length < 6 || body.newPassword.length > 128) {
          res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
          return;
        }
        nextSalt = crypto.randomBytes(16).toString('hex');
        nextHash = hashPassword(body.newPassword, nextSalt);
        shouldBumpToken = true;
      }

      const updated: StaffAccountStored = {
        ...existing,
        fullName: nextFullName,
        role: nextRole,
        active: nextActive,
        salt: nextSalt,
        passwordHash: nextHash,
        tokenVersion: shouldBumpToken ? (existing.tokenVersion || 1) + 1 : existing.tokenVersion || 1,
        updatedAt: new Date().toISOString(),
      };

      const nextList = [...current];
      nextList[idx] = updated;
      store.staffAccounts = nextList;
      writeStore(store);

      res.json({
        member: toPublicStaffAccount(updated),
        staff: nextList.map(toPublicStaffAccount),
      });
    }
  );

  router.delete(
    '/staff/:id',
    requireAdminAuth,
    requireRole('owner'),
    (req: AuthenticatedRequest, res: Response) => {
      const id = sanitizeText(req.params?.id, 80);
      const store = readStore();
      const current = store.staffAccounts ?? [];
      const nextList = current.filter((s) => s.id !== id);
      if (nextList.length === current.length) {
        res.status(404).json({ error: 'Staff member not found.' });
        return;
      }
      store.staffAccounts = nextList;
      writeStore(store);
      res.json({ removedId: id, staff: nextList.map(toPublicStaffAccount) });
    }
  );

  router.get(
    '/ledger',
    requireAdminAuth,
    requireRole('owner', 'finance'),
    (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    const sorted = [...store.ledger].sort((a, b) => {
      const dCmp = b.date.localeCompare(a.date);
      return dCmp !== 0 ? dCmp : b.createdAtMs - a.createdAtMs;
    });
    res.json({ entries: sorted });
  });

  router.post(
    '/ledger',
    requireAdminAuth,
    requireRole('owner', 'finance'),
    (req: AuthenticatedRequest, res: Response) => {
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
    requireRole('owner'),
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

  router.delete(
    '/ledger/seed/clear',
    requireAdminAuth,
    requireRole('owner'),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const beforeCount = store.ledger.length;
      const nextLedger = store.ledger.filter((item) => !item.id.startsWith('led_seed_'));
      const removedCount = beforeCount - nextLedger.length;
      store.ledger = nextLedger;
      writeStore(store);
      res.json({ removedCount, entries: nextLedger });
    }
  );

  router.delete(
    '/ledger/all/clear',
    requireAdminAuth,
    requireRole('owner'),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const removedCount = store.ledger.length;
      store.ledger = [];
      writeStore(store);
      res.json({ removedCount, entries: [] });
    }
  );

  router.delete(
    '/ledger/:id',
    requireAdminAuth,
    requireRole('owner', 'finance'),
    (req: AuthenticatedRequest, res: Response) => {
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
    requireRole('owner', 'procurement', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as { itemId?: unknown; dataUrl?: unknown };
      const itemId = sanitizeText(body?.itemId, 80);
      const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl.trim() : '';

      const isPromoOrPartnerTarget = itemId === 'promo-popup' || itemId === 'partner-logo';
      if (req.adminRole === 'sales' && !isPromoOrPartnerTarget) {
        res.status(403).json({
          error: 'Sales accounts can only upload promo banner or partner logo images.',
        });
        return;
      }
      if (req.adminRole === 'procurement' && isPromoOrPartnerTarget) {
        res.status(403).json({
          error: 'Procurement accounts can only upload book or stationery cover images.',
        });
        return;
      }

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

  router.post(
    '/catalog',
    requireAdminAuth,
    requireRole('owner', 'procurement'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.post(
    '/catalog/bulk-import',
    express.json({ limit: '2mb' }),
    requireAdminAuth,
    requireRole('owner', 'procurement'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as { items?: unknown; skipDuplicates?: unknown };
      if (!Array.isArray(body?.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Please include at least one book row to import.' });
        return;
      }
      if (body.items.length > 250) {
        res.status(400).json({ error: 'Please import up to 250 books at a time.' });
        return;
      }

      const skipDuplicates = body?.skipDuplicates !== false;
      const store = readStore();
      const existingCustom = [...(store.customCatalogItems ?? [])];
      const existingKeys = new Set<string>();
      for (const item of [...CATALOG_BOOKS, ...STATIONERY_ITEMS, ...existingCustom]) {
        existingKeys.add(item.title.trim().toLowerCase());
        const cleanIsbn = item.isbn.replace(/[^0-9xX]/g, '').toLowerCase();
        if (cleanIsbn.length >= 10) {
          existingKeys.add(`isbn:${cleanIsbn}`);
        }
      }

      const addedItems: BookItem[] = [];
      const skippedRows: { row: number; title: string; reason: string }[] = [];
      const baseTs = Date.now();

      body.items.forEach((rawEntry, idx) => {
        if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
          skippedRows.push({ row: idx + 1, title: '', reason: 'Invalid row format.' });
          return;
        }
        const entry = rawEntry as Record<string, unknown>;
        const title = sanitizeText(entry.title, 220);
        const author = sanitizeText(entry.author, 180) || 'Naimal Verified Supply';
        const priceNum = Number(entry.pricePkr);

        if (title.length < 2) {
          skippedRows.push({ row: idx + 1, title: title || '(blank)', reason: 'Title is required.' });
          return;
        }
        if (!Number.isFinite(priceNum) || priceNum < 1 || priceNum > 500_000) {
          skippedRows.push({ row: idx + 1, title, reason: 'Invalid price (Rs. 1–500,000).' });
          return;
        }

        const isbnRaw = sanitizeText(entry.isbn, 60);
        const cleanIsbn = isbnRaw.replace(/[^0-9xX]/g, '').toLowerCase();
        const titleKey = title.toLowerCase();
        if (
          skipDuplicates &&
          (existingKeys.has(titleKey) || (cleanIsbn.length >= 10 && existingKeys.has(`isbn:${cleanIsbn}`)))
        ) {
          skippedRows.push({ row: idx + 1, title, reason: 'Already exists in catalog.' });
          return;
        }

        const categoryRaw = sanitizeText(entry.category, 100) as BookCategory;
        const studyLevelRaw = sanitizeText(entry.studyLevel, 30) as StudyLevel;
        const studyLevel: StudyLevel = VALID_STUDY_LEVELS.has(studyLevelRaw)
          ? studyLevelRaw
          : categoryRaw === 'Office & Corporate Stationery'
            ? 'stationery'
            : categoryRaw === 'Medical & Nursing Books'
              ? 'medical'
              : categoryRaw === 'Novels & Literary Fiction'
                ? 'novels'
                : categoryRaw === 'O Level and A Level Books' || categoryRaw === 'Cambridge Curriculum Books'
                  ? 'olevel'
                  : 'university';

        const category: BookCategory =
          studyLevel === 'stationery'
            ? 'Office & Corporate Stationery'
            : VALID_BOOK_CATEGORIES.has(categoryRaw)
              ? categoryRaw
              : studyLevel === 'medical'
                ? 'Medical & Nursing Books'
                : studyLevel === 'novels'
                  ? 'Novels & Literary Fiction'
                  : studyLevel === 'olevel' || studyLevel === 'alevel'
                    ? 'O Level and A Level Books'
                    : studyLevel === 'children'
                      ? 'School and College Textbooks'
                      : 'University and Academic Books';

        const publisher = sanitizeText(entry.publisher, 140) || 'Naimal Verified Supply';
        const edition = sanitizeText(entry.edition, 100) || '2026 Edition';
        const isbn = isbnRaw || `NB-${String(baseTs).slice(-5)}-${idx + 1}`;
        const synopsis =
          sanitizeText(entry.synopsis, 1500) ||
          `${title} by ${author} — available from Naimal Book Shop with nationwide delivery inside Pakistan and bulk institutional pricing.`;
        const availability =
          entry.availability === 'Bulk Available' || entry.availability === 'On Order'
            ? entry.availability
            : 'In Stock';

        let originalPricePkr: number | undefined;
        if (entry.originalPricePkr !== undefined && entry.originalPricePkr !== null && entry.originalPricePkr !== '') {
          const origNum = Number(entry.originalPricePkr);
          if (Number.isFinite(origNum) && origNum > priceNum && origNum <= 500_000) {
            originalPricePkr = Math.round(origNum);
          }
        }

        let coverImage: string | undefined;
        if (typeof entry.coverImage === 'string' && entry.coverImage.trim()) {
          const trimmedCover = entry.coverImage.trim().slice(0, 400);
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
          if (isAllowedLocal || isAllowedHttps) {
            coverImage = trimmedCover;
          }
        }

        const prefix = studyLevel === 'stationery' ? 'stn' : 'bk';
        const newItem: BookItem = {
          id: `${prefix}_imp_${baseTs}_${idx}_${crypto.randomBytes(2).toString('hex')}`,
          title,
          author,
          category,
          studyLevel,
          ...(studyLevel === 'stationery'
            ? {
                stationeryGroup: VALID_STATIONERY_GROUPS.has(
                  sanitizeText(entry.stationeryGroup, 60) as StationeryGroup
                )
                  ? (sanitizeText(entry.stationeryGroup, 60) as StationeryGroup)
                  : 'Writing & Desk',
              }
            : {}),
          publisher,
          isbn,
          edition,
          pages: studyLevel === 'stationery' ? 1 : 300,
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

        addedItems.push(newItem);
        existingKeys.add(titleKey);
        if (cleanIsbn.length >= 10) {
          existingKeys.add(`isbn:${cleanIsbn}`);
        }
      });

      if (addedItems.length === 0) {
        res.status(400).json({
          error: 'No new valid books could be imported.',
          skippedRows,
        });
        return;
      }

      const customItems = [...addedItems, ...existingCustom];
      store.customCatalogItems = customItems;
      writeStore(store);

      res.status(201).json({
        importedCount: addedItems.length,
        skippedRows,
        overrides: store.catalogOverrides ?? {},
        customItems,
        removedIds: store.removedCatalogIds ?? [],
      });
    }
  );

  router.put(
    '/catalog/:id',
    requireAdminAuth,
    requireRole('owner', 'procurement'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.delete(
    '/catalog/item/:id',
    requireAdminAuth,
    requireRole('owner', 'procurement'),
    (req: AuthenticatedRequest, res: Response) => {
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
    requireRole('owner', 'procurement'),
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

  router.delete(
    '/catalog/:id',
    requireAdminAuth,
    requireRole('owner', 'procurement'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.get(
    '/promo-popup',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ promoPopup: readPromoPopupConfig() });
  });

  router.put(
    '/promo-popup',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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
  router.get(
    '/partners',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ partners: readPartners() });
  });

  router.post(
    '/partners',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.put(
    '/partners/:id',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.delete(
    '/partners/:id',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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

  router.post(
    '/partners/reset',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    store.partners = DEFAULT_PARTNERS.map((p) => ({ ...p, palette: { ...p.palette } }));
    writeStore(store);
    res.json({ partners: store.partners });
  });

  // ── Flash Sale / Deal of the Week Settings ──
  router.get(
    '/flash-sale',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ flashSale: readFlashSaleConfig() });
  });

  router.put(
    '/flash-sale',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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
  router.get(
    '/storefront-promos',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ storefrontPromos: readStorefrontPromosConfig() });
  });

  router.put(
    '/storefront-promos',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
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
    requireRole('owner', 'sales'),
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

  // ── Header Navigation & Custom Book Level Pages (Owner Only) ──
  router.get(
    '/header-nav',
    requireAdminAuth,
    requireRole('owner'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ headerNav: readHeaderNavConfig() });
  });

  router.put(
    '/header-nav',
    requireAdminAuth,
    requireRole('owner'),
    (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<HeaderNavConfig>;
    if (!body || typeof body !== 'object' || !Array.isArray(body.items)) {
      res.status(400).json({ error: 'Invalid header navigation payload.' });
      return;
    }
    const normalized = normalizeHeaderNav({
      items: body.items,
      updatedAtMs: Date.now(),
    });
    const store = readStore();
    store.headerNav = normalized;
    writeStore(store);
    res.json({ headerNav: normalized });
  });

  router.post(
    '/header-nav/reset',
    requireAdminAuth,
    requireRole('owner'),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const resetCopy: HeaderNavConfig = {
        items: DEFAULT_HEADER_NAV.items.map((item) => ({ ...item })),
        updatedAtMs: Date.now(),
      };
      store.headerNav = resetCopy;
      writeStore(store);
      res.json({ headerNav: resetCopy });
    }
  );

  // ── Social Media Links ──
  router.get(
    '/social-links',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ socialLinks: readSocialLinksConfig() });
  });

  router.put(
    '/social-links',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<SocialLinksConfig>;
    if (!body || typeof body !== 'object' || !Array.isArray(body.items)) {
      res.status(400).json({ error: 'Invalid social links payload.' });
      return;
    }
    for (const entry of body.items) {
      if (!entry || typeof entry !== 'object') continue;
      const rawUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
      if (rawUrl && !validateSocialUrl(rawUrl)) {
        const label = sanitizeText(entry.label, 30) || sanitizeText(entry.platform, 20) || 'Social';
        res.status(400).json({
          error: `Please paste a valid ${label} link (for example https://www.${String(entry.platform || 'facebook').toLowerCase()}.com/yourpage).`,
        });
        return;
      }
    }
    const normalized = normalizeSocialLinks({
      items: body.items,
      updatedAtMs: Date.now(),
    });
    const store = readStore();
    store.socialLinks = normalized;
    writeStore(store);
    res.json({ socialLinks: normalized });
  });

  // ── Customer Testimonials ──
  router.get(
    '/testimonials',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    res.json({ testimonials: readTestimonialsConfig() });
  });

  router.put(
    '/testimonials',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<TestimonialsConfig>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid testimonials payload.' });
      return;
    }
    const normalized = normalizeTestimonials({
      enabled: body.enabled,
      headline: body.headline,
      subtitle: body.subtitle,
      items: body.items,
      updatedAtMs: Date.now(),
    });
    const store = readStore();
    store.testimonials = normalized;
    writeStore(store);
    res.json({ testimonials: normalized });
  });

  router.post(
    '/testimonials/reset',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const resetCopy: TestimonialsConfig = {
        ...DEFAULT_TESTIMONIALS,
        items: DEFAULT_TESTIMONIALS.items.map((item) => ({ ...item })),
        updatedAtMs: Date.now(),
      };
      store.testimonials = resetCopy;
      writeStore(store);
      res.json({ testimonials: resetCopy });
    }
  );

  // ── Newsletter Subscribers ──
  router.get(
    '/newsletter',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    res.json({ subscribers: store.newsletterSubscribers ?? [] });
  });

  router.delete(
    '/newsletter/:id',
    requireAdminAuth,
    requireRole('owner', 'sales'),
    (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params?.id, 80);
    const store = readStore();
    const current = store.newsletterSubscribers ?? [];
    const next = current.filter((s) => s.id !== id);
    if (next.length === current.length) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    store.newsletterSubscribers = next;
    writeStore(store);
    res.json({ removedId: id, subscribers: next });
  });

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

  router.get('/header-nav', (_req: Request, res: Response) => {
    res.json({ headerNav: readHeaderNavConfig() });
  });

  router.get('/social-links', (_req: Request, res: Response) => {
    res.json({ socialLinks: readSocialLinksConfig() });
  });

  router.get('/testimonials', (_req: Request, res: Response) => {
    res.json({ testimonials: readTestimonialsConfig() });
  });

  router.post('/newsletter', (req: Request, res: Response) => {
    const body = req.body as { email?: unknown };
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = readStore();
    const list = Array.isArray(store.newsletterSubscribers) ? [...store.newsletterSubscribers] : [];
    const existing = list.find((s) => s.email === email);
    if (existing) {
      res.json({ ok: true, alreadySubscribed: true });
      return;
    }
    const entry: NewsletterSubscriber = {
      id: `sub_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      email,
      subscribedAtIso: new Date().toISOString(),
    };
    list.unshift(entry);
    store.newsletterSubscribers = list.slice(0, 2000);
    writeStore(store);
    res.status(201).json({ ok: true, alreadySubscribed: false });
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
