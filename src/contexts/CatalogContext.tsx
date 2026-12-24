import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CATALOG_BOOKS } from '../data/catalog';
import { DEFAULT_HEADER_NAV } from '../data/headerNav';
import { DEFAULT_PARTNERS } from '../data/partners';
import { DEFAULT_SOCIAL_LINKS, DEFAULT_TESTIMONIALS } from '../data/socialAndReviews';
import { STATIONERY_ITEMS } from '../data/stationery';
import { DEFAULT_STOREFRONT_PROMOS } from '../data/storefrontPromos';
import type {
  BookItem,
  ClientPartner,
  FlashSaleConfig,
  HeaderNavConfig,
  PromoPopupConfig,
  SocialLinksConfig,
  StorefrontPromosConfig,
  TestimonialsConfig,
} from '../types/books';

export interface CatalogOverride {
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
  updatedAtMs?: number;
}

export interface CatalogSnapshotPayload {
  overrides?: Record<string, CatalogOverride>;
  customItems?: BookItem[];
  removedIds?: string[];
}

interface CatalogContextValue {
  books: BookItem[];
  stationery: BookItem[];
  allItems: BookItem[];
  removedItems: BookItem[];
  customItemIds: Set<string>;
  overrides: Record<string, CatalogOverride>;
  promoPopup: PromoPopupConfig | null;
  flashSale: FlashSaleConfig | null;
  storefrontPromos: StorefrontPromosConfig;
  headerNav: HeaderNavConfig;
  socialLinks: SocialLinksConfig;
  testimonials: TestimonialsConfig;
  partners: ClientPartner[];
  refreshCatalog: () => Promise<void>;
  refreshPromoPopup: () => Promise<void>;
  refreshFlashSale: () => Promise<void>;
  refreshStorefrontPromos: () => Promise<void>;
  refreshHeaderNav: () => Promise<void>;
  refreshSocialLinks: () => Promise<void>;
  refreshTestimonials: () => Promise<void>;
  refreshPartners: () => Promise<void>;
  applyServerSnapshot: (snapshot: CatalogSnapshotPayload) => void;
  applyPromoPopup: (config: PromoPopupConfig) => void;
  applyFlashSale: (config: FlashSaleConfig) => void;
  applyStorefrontPromos: (config: StorefrontPromosConfig) => void;
  applyHeaderNav: (config: HeaderNavConfig) => void;
  applySocialLinks: (config: SocialLinksConfig) => void;
  applyTestimonials: (config: TestimonialsConfig) => void;
  applyPartners: (nextPartners: ClientPartner[]) => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

function mergeItem(item: BookItem, ov?: CatalogOverride): BookItem {
  if (!ov) return item;
  return {
    ...item,
    title: typeof ov.title === 'string' && ov.title.trim() ? ov.title : item.title,
    author: typeof ov.author === 'string' && ov.author.trim() ? ov.author : item.author,
    publisher:
      typeof ov.publisher === 'string' && ov.publisher.trim() ? ov.publisher : item.publisher,
    edition: typeof ov.edition === 'string' && ov.edition.trim() ? ov.edition : item.edition,
    isbn: typeof ov.isbn === 'string' && ov.isbn.trim() ? ov.isbn : item.isbn,
    synopsis: typeof ov.synopsis === 'string' && ov.synopsis.trim() ? ov.synopsis : item.synopsis,
    availability: ov.availability ?? item.availability,
    pricePkr: typeof ov.pricePkr === 'number' ? ov.pricePkr : item.pricePkr,
    originalPricePkr:
      ov.originalPricePkr === null
        ? undefined
        : typeof ov.originalPricePkr === 'number'
          ? ov.originalPricePkr
          : item.originalPricePkr,
    coverImage:
      ov.coverImage === null
        ? undefined
        : typeof ov.coverImage === 'string' && ov.coverImage.trim()
          ? ov.coverImage
          : item.coverImage,
  };
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [overrides, setOverrides] = useState<Record<string, CatalogOverride>>({});
  const [customItems, setCustomItems] = useState<BookItem[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [promoPopup, setPromoPopup] = useState<PromoPopupConfig | null>(null);
  const [flashSale, setFlashSale] = useState<FlashSaleConfig | null>(null);
  const [storefrontPromos, setStorefrontPromos] = useState<StorefrontPromosConfig>(
    DEFAULT_STOREFRONT_PROMOS
  );
  const [headerNav, setHeaderNav] = useState<HeaderNavConfig>(DEFAULT_HEADER_NAV);
  const [socialLinks, setSocialLinks] = useState<SocialLinksConfig>(DEFAULT_SOCIAL_LINKS);
  const [testimonials, setTestimonials] = useState<TestimonialsConfig>(DEFAULT_TESTIMONIALS);
  const [partners, setPartners] = useState<ClientPartner[]>(DEFAULT_PARTNERS);

  const applyServerSnapshot = useCallback((snapshot: CatalogSnapshotPayload) => {
    if (snapshot.overrides && typeof snapshot.overrides === 'object') {
      setOverrides(snapshot.overrides);
    }
    if (Array.isArray(snapshot.customItems)) {
      setCustomItems(snapshot.customItems);
    }
    if (Array.isArray(snapshot.removedIds)) {
      setRemovedIds(snapshot.removedIds);
    }
  }, []);

  const applyPromoPopup = useCallback((config: PromoPopupConfig) => {
    setPromoPopup(config);
  }, []);

  const applyFlashSale = useCallback((config: FlashSaleConfig) => {
    setFlashSale(config);
  }, []);

  const applyStorefrontPromos = useCallback((config: StorefrontPromosConfig) => {
    setStorefrontPromos(config);
  }, []);

  const applyHeaderNav = useCallback((config: HeaderNavConfig) => {
    setHeaderNav(config);
  }, []);

  const applySocialLinks = useCallback((config: SocialLinksConfig) => {
    setSocialLinks(config);
  }, []);

  const applyTestimonials = useCallback((config: TestimonialsConfig) => {
    setTestimonials(config);
  }, []);

  const applyPartners = useCallback((nextPartners: ClientPartner[]) => {
    if (Array.isArray(nextPartners)) {
      setPartners(nextPartners);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/overrides');
      if (!res.ok) return;
      const data = (await res.json()) as CatalogSnapshotPayload;
      applyServerSnapshot(data);
    } catch {
      // Keep bundled catalog defaults if offline
    }
  }, [applyServerSnapshot]);

  const refreshPromoPopup = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/promo-popup');
      if (!res.ok) return;
      const data = (await res.json()) as { promoPopup?: PromoPopupConfig };
      if (data.promoPopup) {
        setPromoPopup(data.promoPopup);
      }
    } catch {
      // Ignore if offline
    }
  }, []);

  const refreshFlashSale = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/flash-sale');
      if (!res.ok) return;
      const data = (await res.json()) as { flashSale?: FlashSaleConfig };
      if (data.flashSale) {
        setFlashSale(data.flashSale);
      }
    } catch {
      // Ignore if offline
    }
  }, []);

  const refreshStorefrontPromos = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/storefront-promos');
      if (!res.ok) return;
      const data = (await res.json()) as { storefrontPromos?: StorefrontPromosConfig };
      if (data.storefrontPromos) {
        setStorefrontPromos(data.storefrontPromos);
      }
    } catch {
      // Keep bundled defaults if offline
    }
  }, []);

  const refreshHeaderNav = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/header-nav');
      if (!res.ok) return;
      const data = (await res.json()) as { headerNav?: HeaderNavConfig };
      if (data.headerNav && Array.isArray(data.headerNav.items)) {
        setHeaderNav(data.headerNav);
      }
    } catch {
      // Keep default header tabs if offline
    }
  }, []);

  const refreshSocialLinks = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/social-links');
      if (!res.ok) return;
      const data = (await res.json()) as { socialLinks?: SocialLinksConfig };
      if (data.socialLinks && Array.isArray(data.socialLinks.items)) {
        setSocialLinks(data.socialLinks);
      }
    } catch {
      // Keep defaults if offline
    }
  }, []);

  const refreshTestimonials = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/testimonials');
      if (!res.ok) return;
      const data = (await res.json()) as { testimonials?: TestimonialsConfig };
      if (data.testimonials && Array.isArray(data.testimonials.items)) {
        setTestimonials(data.testimonials);
      }
    } catch {
      // Keep defaults if offline
    }
  }, []);

  const refreshPartners = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog/partners');
      if (!res.ok) return;
      const data = (await res.json()) as { partners?: ClientPartner[] };
      if (Array.isArray(data.partners)) {
        setPartners(data.partners);
      }
    } catch {
      // Keep default partners if offline
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
    void refreshPromoPopup();
    void refreshFlashSale();
    void refreshStorefrontPromos();
    void refreshHeaderNav();
    void refreshSocialLinks();
    void refreshTestimonials();
    void refreshPartners();
  }, [
    refreshCatalog,
    refreshPromoPopup,
    refreshFlashSale,
    refreshStorefrontPromos,
    refreshHeaderNav,
    refreshSocialLinks,
    refreshTestimonials,
    refreshPartners,
  ]);

  const removedIdSet = useMemo(() => new Set(removedIds), [removedIds]);
  const customItemIds = useMemo(
    () => new Set(customItems.map((item) => item.id)),
    [customItems]
  );

  const books = useMemo(() => {
    const customBooks = customItems
      .filter((c) => c.studyLevel !== 'stationery' && !removedIdSet.has(c.id))
      .map((c) => mergeItem(c, overrides[c.id]));
    const defaultBooks = CATALOG_BOOKS.filter((b) => !removedIdSet.has(b.id)).map((b) =>
      mergeItem(b, overrides[b.id])
    );
    return [...customBooks, ...defaultBooks];
  }, [customItems, overrides, removedIdSet]);

  const stationery = useMemo(() => {
    const customStationery = customItems
      .filter((c) => c.studyLevel === 'stationery' && !removedIdSet.has(c.id))
      .map((c) => mergeItem(c, overrides[c.id]));
    const defaultStationery = STATIONERY_ITEMS.filter((s) => !removedIdSet.has(s.id)).map((s) =>
      mergeItem(s, overrides[s.id])
    );
    return [...customStationery, ...defaultStationery];
  }, [customItems, overrides, removedIdSet]);

  const removedItems = useMemo(
    () =>
      [...CATALOG_BOOKS, ...STATIONERY_ITEMS]
        .filter((item) => removedIdSet.has(item.id))
        .map((item) => mergeItem(item, overrides[item.id])),
    [removedIdSet, overrides]
  );

  const allItems = useMemo(() => [...books, ...stationery], [books, stationery]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      books,
      stationery,
      allItems,
      removedItems,
      customItemIds,
      overrides,
      promoPopup,
      flashSale,
      storefrontPromos,
      headerNav,
      socialLinks,
      testimonials,
      partners,
      refreshCatalog,
      refreshPromoPopup,
      refreshFlashSale,
      refreshStorefrontPromos,
      refreshHeaderNav,
      refreshSocialLinks,
      refreshTestimonials,
      refreshPartners,
      applyServerSnapshot,
      applyPromoPopup,
      applyFlashSale,
      applyStorefrontPromos,
      applyHeaderNav,
      applySocialLinks,
      applyTestimonials,
      applyPartners,
    }),
    [
      books,
      stationery,
      allItems,
      removedItems,
      customItemIds,
      overrides,
      promoPopup,
      flashSale,
      storefrontPromos,
      headerNav,
      socialLinks,
      testimonials,
      partners,
      refreshCatalog,
      refreshPromoPopup,
      refreshFlashSale,
      refreshStorefrontPromos,
      refreshHeaderNav,
      refreshSocialLinks,
      refreshTestimonials,
      refreshPartners,
      applyServerSnapshot,
      applyPromoPopup,
      applyFlashSale,
      applyStorefrontPromos,
      applyHeaderNav,
      applySocialLinks,
      applyTestimonials,
      applyPartners,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
