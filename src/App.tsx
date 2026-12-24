/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import type { AccountTab } from './components/AccountModal';
import { BookReelsSlider } from './components/BookReelsSlider';
import { CategoriesSection } from './components/CategoriesSection';
import { CombosAndBundlesSection } from './components/CombosAndBundlesSection';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeaturedBooksSection, ShelfTab } from './components/FeaturedBooksSection';
import { FlashSaleSection } from './components/FlashSaleSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InstitutionalClientsSection } from './components/InstitutionalClientsSection';
import { OfficeStationerySection } from './components/OfficeStationerySection';
import { RequestBookSection } from './components/RequestBookSection';
import { ServicesAndBulkSection } from './components/ServicesAndBulkSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { CatalogProvider, useCatalog } from './contexts/CatalogContext';
import { FirebaseProvider, useFirebase } from './contexts/FirebaseContext';
import { AdminRole, BookCategory, BookItem, CartItem, StorePage } from './types/books';

const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);
const DepartmentPageView = lazy(() =>
  import('./components/DepartmentPageView').then((m) => ({ default: m.DepartmentPageView }))
);
const CustomLevelPageView = lazy(() =>
  import('./components/CustomLevelPageView').then((m) => ({ default: m.CustomLevelPageView }))
);
const OfficeStationeryPageView = lazy(() =>
  import('./components/OfficeStationeryPageView').then((m) => ({
    default: m.OfficeStationeryPageView,
  }))
);
const BookDetailModal = lazy(() =>
  import('./components/BookDetailModal').then((m) => ({ default: m.BookDetailModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const BulkQuoteModal = lazy(() =>
  import('./components/BulkQuoteModal').then((m) => ({ default: m.BulkQuoteModal }))
);
const AccountModal = lazy(() =>
  import('./components/AccountModal').then((m) => ({ default: m.AccountModal }))
);
const OffersPopupModal = lazy(() =>
  import('./components/OffersPopupModal').then((m) => ({ default: m.OffersPopupModal }))
);
const BookstoreChatbot = lazy(() =>
  import('./components/BookstoreChatbot').then((m) => ({ default: m.BookstoreChatbot }))
);

const CART_STORAGE_KEY = 'naimal_enterprises_cart_v1';
const WISHLIST_STORAGE_KEY = 'naimal_enterprises_wishlist_v1';
const PROMO_DISMISSED_KEY = 'naimal_promo_dismissed_v1';

const PAGE_HASH_MAP: Record<StorePage, string> = {
  home: '#home',
  children: '#children-books',
  olevel: '#o-level-books',
  alevel: '#a-level-books',
  university: '#university-books',
  medical: '#medical-nursing-books',
  novels: '#novels',
  stationery: '#office-stationery',
  admin: '#admin-dashboard',
};

function parsePageFromHash(): StorePage {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.toLowerCase();
  if (hash === '#children-books') return 'children';
  if (hash === '#o-level-books') return 'olevel';
  if (hash === '#a-level-books') return 'alevel';
  if (hash === '#university-books') return 'university';
  if (hash === '#medical-nursing-books') return 'medical';
  if (hash === '#novels') return 'novels';
  if (hash === '#office-stationery') return 'stationery';
  if (hash === '#admin-dashboard') return 'admin';
  return 'home';
}

function parseCustomLevelFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (hash.toLowerCase().startsWith('#level-')) {
    const id = hash.slice(7).trim();
    return id.length >= 2 ? id : null;
  }
  return null;
}

function StorefrontApp() {
  const [activePage, setActivePage] = useState<StorePage>(parsePageFromHash);
  const [activeCustomLevelId, setActiveCustomLevelId] = useState<string | null>(
    parseCustomLevelFromHash
  );
  const [selectedCategory, setSelectedCategory] = useState<BookCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [shelfTab, setShelfTab] = useState<ShelfTab>('all');

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const { isAdmin, adminAlertMessage, dismissAdminAlert } = useFirebase();
  const { promoPopup, headerNav } = useCatalog();
  const [cartOpen, setCartOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [bulkQuoteOpen, setBulkQuoteOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTabRequest, setAccountTabRequest] = useState<AccountTab>('profile');
  const [inspectedBook, setInspectedBook] = useState<BookItem | null>(null);
  const [cartFeedback, setCartFeedback] = useState<string | null>(null);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoAutoHandledVersion, setPromoAutoHandledVersion] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>('owner');
  const [adminDisplayName, setAdminDisplayName] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parsePageFromHash());
      setActiveCustomLevelId(parseCustomLevelFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigatePage = (page: StorePage) => {
    setActiveCustomLevelId(null);
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const nextHash = PAGE_HASH_MAP[page];
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCustomLevel = (levelId: string) => {
    setActiveCustomLevelId(levelId);
    setActivePage('home');
    if (typeof window !== 'undefined') {
      const nextHash = `#level-${levelId}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeCustomLevel = activeCustomLevelId
    ? headerNav.items.find((item) => item.isCustom && item.id === activeCustomLevelId) ?? null
    : null;

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    if (!cartFeedback) return;
    const timer = window.setTimeout(() => setCartFeedback(null), 2600);
    return () => window.clearTimeout(timer);
  }, [cartFeedback]);

  useEffect(() => {
    if (activePage === 'admin') {
      setPromoOpen(false);
      return;
    }
    if (!promoPopup || !promoPopup.enabled) {
      setPromoOpen(false);
      return;
    }

    const versionKey = String(promoPopup.updatedAtMs ?? 0);
    if (promoAutoHandledVersion === versionKey) {
      return;
    }

    if (promoPopup.showFrequency === 'once_per_session') {
      try {
        const dismissedVersion = sessionStorage.getItem(PROMO_DISMISSED_KEY);
        if (dismissedVersion === versionKey) {
          setPromoAutoHandledVersion(versionKey);
          return;
        }
      } catch {
        // Ignore restricted sessionStorage errors
      }
    }

    const timer = window.setTimeout(() => {
      setPromoOpen(true);
      setPromoAutoHandledVersion(versionKey);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [activePage, promoPopup, promoAutoHandledVersion]);

  const handleClosePromoPopup = () => {
    setPromoOpen(false);
    if (promoPopup) {
      try {
        sessionStorage.setItem(PROMO_DISMISSED_KEY, String(promoPopup.updatedAtMs ?? 0));
      } catch {
        // Ignore storage restrictions
      }
    }
  };

  const handleExplorePromoDeal = (targetPage: Exclude<StorePage, 'admin'>) => {
    if (targetPage === 'home') {
      handleNavigatePage('home');
      setSelectedCategory('All');
      setShelfTab('deals');
      window.setTimeout(() => {
        const booksEl = document.getElementById('books');
        if (booksEl) {
          booksEl.scrollIntoView({ behavior: 'smooth' });
        }
      }, 80);
    } else {
      handleNavigatePage(targetPage);
    }
  };

  const handleAddToCart = (book: BookItem, qty = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.book.id === book.id);
      if (existing) {
        return prev.map((item) =>
          item.book.id === book.id
            ? { ...item, quantity: Math.min(200, item.quantity + qty) }
            : item
        );
      }
      return [...prev, { book, quantity: qty }];
    });
    setCartFeedback(`Added "${book.title}" to your book bag.`);
  };

  const handleAddBundleToCart = (items: BookItem[], label: string) => {
    if (items.length === 0) return;
    setCartItems((prev) => {
      const next = [...prev];
      for (const book of items) {
        const idx = next.findIndex((entry) => entry.book.id === book.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: Math.min(200, next[idx].quantity + 1) };
        } else {
          next.push({ book, quantity: 1 });
        }
      }
      return next;
    });
    setCartFeedback(`Added ${items.length} items from "${label}" to your bag.`);
  };

  const handleToggleWishlist = (bookId: string) => {
    setWishlistIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  };

  const handleUpdateQty = (bookId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.book.id === bookId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (bookId: string) => {
    setCartItems((prev) => prev.filter((item) => item.book.id !== bookId));
  };

  const handleOpenWishlist = () => {
    setActivePage('home');
    setShelfTab('wishlist');
    setSelectedCategory('All');
    window.setTimeout(() => {
      const booksEl = document.getElementById('books');
      if (booksEl) {
        booksEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + item.book.pricePkr * item.quantity,
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas text-ink-950">
      <Header
        activePage={activePage}
        activeCustomLevelId={activeCustomLevel?.id ?? null}
        onNavigatePage={handleNavigatePage}
        onSelectCustomLevel={handleSelectCustomLevel}
        cartCount={totalBagCount}
        cartSubtotal={cartSubtotal}
        wishlistCount={wishlistIds.length}
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        onSearchChange={setSearchQuery}
        onSelectCategory={setSelectedCategory}
        onSelectShelf={setShelfTab}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={handleOpenWishlist}
        onOpenAccount={() => {
          setAccountTabRequest('profile');
          setAccountOpen(true);
        }}
        onOpenAdminDesk={() => {
          setAccountTabRequest('admin');
          setAccountOpen(true);
        }}
        onOpenBulkQuote={() => setBulkQuoteOpen(true)}
        onOpenChat={() => setChatOpen(true)}
      />

      <main className="flex-1">
        {activeCustomLevel ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center text-sm font-medium text-royal-700">
                Loading {activeCustomLevel.label}...
              </div>
            }
          >
            <CustomLevelPageView
              level={activeCustomLevel}
              searchQuery={searchQuery}
              wishlistIds={wishlistIds}
              onNavigatePage={handleNavigatePage}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(book) => handleAddToCart(book, 1)}
              onInspectBook={(book) => setInspectedBook(book)}
              onOpenBulkQuote={() => setBulkQuoteOpen(true)}
            />
          </Suspense>
        ) : activePage === 'home' ? (
          <>
            <HeroSection
              onOpenBulkQuote={() => setBulkQuoteOpen(true)}
              onNavigatePage={handleNavigatePage}
              onInspectBook={(book) => setInspectedBook(book)}
            />

            <InstitutionalClientsSection onOpenBulkQuote={() => setBulkQuoteOpen(true)} />

            <FlashSaleSection
              onAddToCart={(book) => handleAddToCart(book, 1)}
              onInspectBook={(book) => setInspectedBook(book)}
            />

            <FeaturedBooksSection
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              shelfTab={shelfTab}
              onShelfTabChange={setShelfTab}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(book) => handleAddToCart(book, 1)}
              onInspectBook={(book) => setInspectedBook(book)}
            />

            <CombosAndBundlesSection
              onAddBundleToCart={handleAddBundleToCart}
              onInspectBook={(book) => setInspectedBook(book)}
            />

            <BookReelsSlider
              onSelectCategory={(cat) => setSelectedCategory(cat)}
              onInspectBook={(book) => setInspectedBook(book)}
            />

            <CategoriesSection
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            <OfficeStationerySection
              onNavigatePage={handleNavigatePage}
              onAddToCart={(item) => handleAddToCart(item, 1)}
              onInspectBook={(item) => setInspectedBook(item)}
              onOpenBulkQuote={() => setBulkQuoteOpen(true)}
            />

            <RequestBookSection />

            <ServicesAndBulkSection onOpenBulkQuote={() => setBulkQuoteOpen(true)} />

            <TestimonialsSection />

            <ContactSection />
          </>
        ) : activePage === 'admin' ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center text-sm font-medium text-slate-500">
                Loading Admin Dashboard...
              </div>
            }
          >
            <AdminDashboardView
              adminToken={adminToken}
              adminUsername={adminUsername}
              adminRole={adminRole}
              adminDisplayName={adminDisplayName}
              onAuthenticated={(token, username, role = 'owner', displayName = null) => {
                setAdminToken(token);
                setAdminUsername(username);
                setAdminRole(role);
                setAdminDisplayName(displayName);
              }}
              onSignOutAdmin={() => {
                setAdminToken(null);
                setAdminUsername(null);
                setAdminRole('owner');
                setAdminDisplayName(null);
              }}
              onNavigatePage={handleNavigatePage}
              onOpenFulfillmentDesk={() => {
                setAccountTabRequest('admin');
                setAccountOpen(true);
              }}
            />
          </Suspense>
        ) : activePage === 'stationery' ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center text-sm font-medium text-amber-700">
                Loading Office Stationery...
              </div>
            }
          >
            <OfficeStationeryPageView
              searchQuery={searchQuery}
              wishlistIds={wishlistIds}
              onNavigatePage={handleNavigatePage}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(item) => handleAddToCart(item, 1)}
              onInspectBook={(item) => setInspectedBook(item)}
              onOpenBulkQuote={() => setBulkQuoteOpen(true)}
            />
          </Suspense>
        ) : (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center text-sm font-medium text-royal-700">
                Loading Book Collection...
              </div>
            }
          >
            <DepartmentPageView
              page={activePage}
              searchQuery={searchQuery}
              wishlistIds={wishlistIds}
              onNavigatePage={handleNavigatePage}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(book) => handleAddToCart(book, 1)}
              onInspectBook={(book) => setInspectedBook(book)}
              onOpenBulkQuote={() => setBulkQuoteOpen(true)}
            />
          </Suspense>
        )}
      </main>

      <Footer
        onNavigatePage={handleNavigatePage}
        onSelectCustomLevel={handleSelectCustomLevel}
        onSelectCategory={(cat) => {
          handleNavigatePage('home');
          setSelectedCategory(cat);
        }}
        onOpenBulkQuote={() => setBulkQuoteOpen(true)}
      />

      {/* Non-blocking Cart Toast Feedback */}
      {cartFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-5 z-40 bg-ink-950 text-white px-4 py-3 rounded-xl shadow-lg border border-white/15 flex items-center gap-4 text-sm"
        >
          <span className="max-w-xs truncate">{cartFeedback}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="text-xs font-semibold text-gold-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            View Bag
          </button>
        </div>
      )}

      {inspectedBook && (
        <Suspense fallback={null}>
          <BookDetailModal
            book={inspectedBook}
            isWishlisted={wishlistIds.includes(inspectedBook.id)}
            onToggleWishlist={handleToggleWishlist}
            onClose={() => setInspectedBook(null)}
            onAddToCart={handleAddToCart}
            onRequestBulk={() => setBulkQuoteOpen(true)}
          />
        </Suspense>
      )}

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            items={cartItems}
            onClose={() => setCartOpen(false)}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={() => setCartItems([])}
          />
        </Suspense>
      )}

      {bulkQuoteOpen && (
        <Suspense fallback={null}>
          <BulkQuoteModal
            open={bulkQuoteOpen}
            onClose={() => setBulkQuoteOpen(false)}
          />
        </Suspense>
      )}

      {/* Real-time Admin Order Intimation Banner */}
      {isAdmin && adminAlertMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-40 max-w-md bg-ink-950 text-white px-4 py-3.5 rounded-xl shadow-xl border-2 border-gold-400 flex items-center gap-3 text-sm"
        >
          <Bell className="w-5 h-5 text-gold-400 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-xs sm:text-sm font-medium">{adminAlertMessage}</span>
          <button
            type="button"
            onClick={() => {
              setAccountTabRequest('admin');
              setAccountOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-md bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            View Order
          </button>
          <button
            type="button"
            onClick={dismissAdminAlert}
            aria-label="Dismiss order notification"
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {accountOpen && (
        <Suspense fallback={null}>
          <AccountModal
            open={accountOpen}
            initialTab={accountTabRequest}
            onClose={() => setAccountOpen(false)}
          />
        </Suspense>
      )}

      {activePage !== 'admin' && promoOpen && (
        <Suspense fallback={null}>
          <OffersPopupModal
            open={promoOpen}
            config={promoPopup}
            onClose={handleClosePromoPopup}
            onExploreDeal={handleExplorePromoDeal}
            onOpenBulkQuote={() => setBulkQuoteOpen(true)}
          />
        </Suspense>
      )}

      {activePage !== 'admin' && (
        <Suspense fallback={null}>
          <BookstoreChatbot
            open={chatOpen}
            onToggleOpen={setChatOpen}
            onInspectBook={(book) => setInspectedBook(book)}
            onAddToCart={(book) => handleAddToCart(book, 1)}
            onOpenBulkQuote={() => {
              setChatOpen(false);
              setBulkQuoteOpen(true);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <CatalogProvider>
          <StorefrontApp />
        </CatalogProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
