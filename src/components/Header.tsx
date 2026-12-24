import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  ChevronDown,
  Heart,
  Menu,
  MessageSquareText,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { useFirebase } from '../contexts/FirebaseContext';
import { ALL_CATEGORIES } from '../data/catalog';
import { BookCategory, StorePage } from '../types/books';

interface HeaderProps {
  activePage: StorePage;
  activeCustomLevelId?: string | null;
  onNavigatePage: (page: StorePage) => void;
  onSelectCustomLevel?: (levelId: string) => void;
  cartCount: number;
  cartSubtotal: number;
  wishlistCount: number;
  searchQuery: string;
  selectedCategory: BookCategory | 'All';
  onSearchChange: (q: string) => void;
  onSelectCategory: (cat: BookCategory | 'All') => void;
  onSelectShelf: (shelf: 'all' | 'bestsellers' | 'new_arrivals' | 'deals' | 'wishlist') => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAccount: () => void;
  onOpenAdminDesk?: () => void;
  onOpenBulkQuote: () => void;
  onOpenChat?: () => void;
}

export function Header({
  activePage,
  activeCustomLevelId = null,
  onNavigatePage,
  onSelectCustomLevel,
  cartCount,
  cartSubtotal,
  wishlistCount,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onSelectCategory,
  onSelectShelf,
  onOpenCart,
  onOpenWishlist,
  onOpenAccount,
  onOpenAdminDesk,
  onOpenBulkQuote,
  onOpenChat,
}: HeaderProps) {
  const { user, userProfile, isAdmin, totalPendingAdminCount } = useFirebase();
  const { storefrontPromos, headerNav } = useCatalog();
  const marquee = storefrontPromos.marquee;
  const visibleHeaderLinks = headerNav.items.filter((item) => item.enabled);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  const handleAccountClick = () => {
    onOpenAccount();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = activePage === 'home' ? 'books' : 'department-catalog';
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectPage = (page: StorePage) => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage(page);
  };

  const handleSelectCustom = (levelId: string) => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    onSelectCustomLevel?.(levelId);
  };

  const jumpToBooks = (
    category: BookCategory | 'All',
    shelf: 'all' | 'bestsellers' | 'new_arrivals' | 'deals' | 'wishlist'
  ) => {
    onNavigatePage('home');
    onSelectCategory(category);
    onSelectShelf(shelf);
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      const booksEl = document.getElementById('books');
      if (booksEl) {
        booksEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  const jumpToHomeSection = (sectionId: string) => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    if (activePage !== 'home') {
      onNavigatePage('home');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="sticky top-0 z-40 shadow-sm">
      {/* Tier 1: Slim Moving Announcement Marquee Bar */}
      {showAnnouncement && marquee.enabled && marquee.items.length > 0 && (
        <div className="bg-ink-950 text-white text-xs border-b border-white/10">
          <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
            <div className="naimal-marquee-wrap flex-1 min-w-0 pr-3 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_94%,transparent)]">
              <div className="naimal-marquee-track items-center whitespace-nowrap">
                {[0, 1].map((loopIdx) => (
                  <div
                    key={loopIdx}
                    aria-hidden={loopIdx === 1}
                    className="flex shrink-0 items-center gap-8 pr-8"
                  >
                    {marquee.items.map((item) => {
                      const highlightClass =
                        item.tone === 'blue'
                          ? 'font-semibold text-blue-300'
                          : item.tone === 'gold'
                            ? 'font-bold text-gold-400'
                            : 'font-semibold text-white';
                      return (
                        <React.Fragment key={`${loopIdx}-${item.id}`}>
                          <span>
                            {item.highlight && (
                              <span className={highlightClass}>{item.highlight} </span>
                            )}
                            {item.text.replaceAll('+3412170973', '+92 341 2170973')}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">•</span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href="https://wa.me/923412170973"
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline font-mono text-[11px] text-gold-400 hover:underline whitespace-nowrap"
              >
                {(marquee.whatsappLabel || 'WhatsApp: +92 341 2170973').replace(
                  '+3412170973',
                  '+92 341 2170973'
                )}
              </a>
              <button
                type="button"
                onClick={() => setShowAnnouncement(false)}
                aria-label="Dismiss announcement"
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tier 2: Main Light Bookstore Header (Logo + Search Bar + Account/Wishlist/Cart) */}
      <header className="bg-surface-card border-b border-slate-200/90">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 lg:gap-8">
          {/* Logo / Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectPage('home')}
            className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-royal-700 cursor-pointer"
          >
            <img
              src="/assets/aistudio/NE_Logo_e93a059e.webp"
              alt="Naimal Book Shop logo"
              width={48}
              height={48}
              decoding="async"
              fetchPriority="high"
              className="w-11 h-11 sm:w-12 sm:h-12 object-contain rounded-xl bg-white p-0.5 border border-blue-200/80 shadow-xs shrink-0"
            />
            <span className="font-display text-lg sm:text-2xl font-bold tracking-tight text-ink-950 whitespace-nowrap">
              Naimal <span className="text-royal-700">Book Shop</span>
            </span>
          </button>

          {/* Central Global Bookstore Search Bar (Desktop & Tablet) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl items-stretch border-2 border-ink-950 rounded-lg overflow-hidden bg-surface-elevated"
          >
            <select
              value={selectedCategory}
              onChange={(e) => {
                const cat = e.target.value as BookCategory | 'All';
                onNavigatePage('home');
                onSelectCategory(cat);
              }}
              aria-label="Select book category"
              className="bg-surface-soft border-r border-slate-200 px-3 text-xs font-semibold text-ink-950 focus:outline-none max-w-[175px] truncate cursor-pointer"
            >
              <option value="All">All Categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search for books, authors, Cambridge editions, or ISBN..."
              aria-label="Search books by title, author, or ISBN"
              className="flex-1 px-4 py-2.5 text-sm text-ink-950 placeholder:text-slate-400 bg-transparent focus:outline-none"
            />

            <button
              type="submit"
              aria-label="Search catalog"
              className="px-5 bg-gold-400 hover:bg-gold-500 text-ink-950 font-bold text-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span className="hidden lg:inline">Search</span>
            </button>
          </form>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAdmin && onOpenAdminDesk && (
              <button
                type="button"
                onClick={onOpenAdminDesk}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  totalPendingAdminCount > 0
                    ? 'bg-gold-400 hover:bg-gold-500 text-ink-950 border-ink-950 shadow-xs'
                    : 'bg-royal-700 hover:bg-ink-950 text-white border-royal-700'
                }`}
                title="Open Shop Orders & Fulfillment Desk"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Orders</span>
                <span className="font-mono tabular-nums px-1.5 py-0.5 rounded-full text-[11px] bg-ink-950 text-gold-400">
                  {totalPendingAdminCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAccountClick}
              className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-ink-950 hover:text-royal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-royal-700" aria-hidden="true" />
              <span className="hidden sm:inline max-w-[110px] truncate">
                {user ? userProfile?.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved wishlist with ${wishlistCount} books`}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] text-xs font-semibold text-ink-950 hover:bg-surface-soft rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className="w-4 h-4 text-royal-700" aria-hidden="true" />
              <span className="font-mono tabular-nums">{wishlistCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping cart with ${cartCount} items`}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-ink-950 hover:bg-royal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-gold-400" aria-hidden="true" />
              <span className="font-mono tabular-nums text-gold-400">{cartCount}</span>
              <span className="hidden xl:inline font-mono tabular-nums text-xs text-slate-200 border-l border-white/20 pl-2">
                Rs. {cartSubtotal.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink-950 hover:bg-surface-soft transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-stretch border-2 border-ink-950 rounded-lg overflow-hidden bg-surface-elevated"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search books, authors, ISBN..."
              aria-label="Mobile search books"
              className="flex-1 px-3.5 py-2 text-sm text-ink-950 placeholder:text-slate-400 bg-transparent focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="px-4 bg-gold-400 text-ink-950 font-bold text-sm flex items-center justify-center"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </header>

      {/* Tier 3: Royal Blue Navigation Strip (Centered Layout) */}
      <nav
        aria-label="Storefront Navigation"
        className="hidden lg:block bg-royal-700 text-white border-b border-navy-900"
      >
        <div className="max-w-[1320px] mx-auto px-4 lg:px-6 flex items-center justify-center gap-1 xl:gap-2 h-11">
          {/* All Categories Mega Dropdown Trigger */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              aria-expanded={categoriesOpen}
              className="inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 h-11 bg-gold-400 hover:bg-gold-500 text-ink-950 text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="xl:hidden">CATEGORIES</span>
              <span className="hidden xl:inline">ALL CATEGORIES</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {categoriesOpen && (
              <div className="absolute left-0 top-11 w-72 bg-surface-elevated text-ink-950 border border-slate-200 shadow-xl rounded-b-xl py-2 z-50">
                <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-royal-700">
                  Study Level Pages
                </div>
                {visibleHeaderLinks.map((p) => {
                  const isActive = p.isCustom
                    ? activeCustomLevelId === p.id
                    : !activeCustomLevelId && activePage === p.id;
                  const isStationery = !p.isCustom && p.id === 'stationery';
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        p.isCustom ? handleSelectCustom(p.id) : handleSelectPage(p.id as StorePage)
                      }
                      className={`w-full text-left px-4 py-2 text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                        isStationery
                          ? isActive
                            ? 'bg-gold-400 text-ink-950 font-extrabold'
                            : 'bg-amber-50 text-amber-900 font-extrabold hover:bg-amber-200 hover:text-ink-950'
                          : isActive
                            ? 'bg-royal-700 text-gold-400 font-bold'
                            : 'text-ink-950 font-bold hover:bg-gold-100'
                      }`}
                    >
                      {isStationery && <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      <span>{p.label}</span>
                    </button>
                  );
                })}
                <div className="my-1.5 border-t border-slate-200" />
                <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Subject Divisions
                </div>
                {ALL_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => jumpToBooks(category, 'all')}
                    className="w-full text-left px-4 py-1.5 text-xs font-medium text-ink-950 hover:bg-gold-100 hover:text-ink-950 transition-colors cursor-pointer"
                  >
                    {category}
                  </button>
                ))}
                <div className="my-1.5 border-t border-slate-200" />
                <div className="px-4 py-1 flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => jumpToHomeSection('services')}
                    className="text-royal-700 hover:underline cursor-pointer"
                  >
                    Services &amp; Bulk
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => jumpToHomeSection('contact')}
                    className="text-royal-700 hover:underline cursor-pointer"
                  >
                    Contact Us
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Page Links + Office Stationery Golden Button */}
          <div className="flex items-center gap-0.5 xl:gap-1 text-xs font-semibold overflow-x-auto max-w-[780px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visibleHeaderLinks.map((pageItem) => {
              const isStationery = !pageItem.isCustom && pageItem.id === 'stationery';
              const isActive = pageItem.isCustom
                ? activeCustomLevelId === pageItem.id
                : !activeCustomLevelId && activePage === pageItem.id;

              if (isStationery) {
                return (
                  <button
                    key={pageItem.id}
                    type="button"
                    onClick={() => handleSelectPage('stationery')}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-md font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-amber-300 text-ink-950 shadow-sm ring-2 ring-white'
                        : 'bg-gold-400 hover:bg-amber-300 text-ink-950 border border-amber-300 shadow-xs'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{pageItem.shortLabel || pageItem.label}</span>
                  </button>
                );
              }

              return (
                <button
                  key={pageItem.id}
                  type="button"
                  onClick={() =>
                    pageItem.isCustom
                      ? handleSelectCustom(pageItem.id)
                      : handleSelectPage(pageItem.id as StorePage)
                  }
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-2 xl:px-2.5 py-1.5 rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gold-400 text-ink-950 font-bold shadow-xs'
                      : pageItem.isCustom
                        ? 'text-gold-200 hover:bg-white/10 hover:text-gold-400'
                        : 'text-white hover:bg-white/10 hover:text-gold-400'
                  }`}
                >
                  {pageItem.shortLabel || pageItem.label}
                </button>
              );
            })}
          </div>

          <span className="h-4 w-px bg-white/25 mx-0.5 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-1.5 xl:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectPage('admin')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'admin'
                  ? 'bg-gold-400 text-ink-950 shadow-xs'
                  : 'bg-navy-900/70 hover:bg-navy-900 text-white border border-white/20'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-gold-400" aria-hidden="true" />
              <span className="xl:hidden">Admin</span>
              <span className="hidden xl:inline">Admin Dashboard</span>
            </button>

            <button
              type="button"
              onClick={onOpenBulkQuote}
              className="px-1.5 py-1 text-xs font-bold text-gold-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bulk Quote
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Storefront Navigation"
          className="lg:hidden bg-surface-elevated border-b border-slate-200 px-4 py-4 space-y-1 max-h-[75vh] overflow-y-auto"
        >
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-royal-700">
            Book Pages
          </p>
          {visibleHeaderLinks.map((pageItem) => {
            const isStationery = !pageItem.isCustom && pageItem.id === 'stationery';
            const isActive = pageItem.isCustom
              ? activeCustomLevelId === pageItem.id
              : !activeCustomLevelId && activePage === pageItem.id;
            return (
              <button
                key={pageItem.id}
                type="button"
                onClick={() =>
                  pageItem.isCustom
                    ? handleSelectCustom(pageItem.id)
                    : handleSelectPage(pageItem.id as StorePage)
                }
                className={`w-full text-left flex items-center gap-2 min-h-[44px] px-3 text-sm rounded-lg cursor-pointer ${
                  isStationery
                    ? isActive
                      ? 'bg-gold-400 text-ink-950 font-extrabold'
                      : 'bg-amber-50 text-amber-900 border border-amber-200 font-extrabold hover:bg-amber-200 hover:text-ink-950'
                    : isActive
                      ? 'bg-royal-700 text-gold-400 font-semibold'
                      : 'text-ink-950 font-semibold hover:bg-surface-soft'
                }`}
              >
                {isStationery && <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>{pageItem.label}</span>
              </button>
            );
          })}

          <div className="my-2 border-t border-slate-200" />
          <button
            type="button"
            onClick={() => jumpToHomeSection('services')}
            className="w-full text-left flex items-center min-h-[44px] px-3 text-sm font-semibold text-ink-950 hover:bg-surface-soft rounded-lg cursor-pointer"
          >
            Our Services &amp; Bulk Orders
          </button>
          <button
            type="button"
            onClick={() => handleSelectPage('admin')}
            className="w-full text-left flex items-center gap-2 min-h-[44px] px-3 text-sm font-bold text-navy-900 hover:bg-gold-100 rounded-lg cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-royal-700" aria-hidden="true" />
            <span>Admin Dashboard (Sales &amp; Profit)</span>
          </button>
          {onOpenChat && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenChat();
              }}
              className="w-full text-left flex items-center gap-2 min-h-[44px] px-3 text-sm font-bold text-royal-700 hover:bg-blue-50 rounded-lg cursor-pointer"
            >
              <MessageSquareText className="w-4 h-4 text-royal-700" aria-hidden="true" />
              <span>AI Book Assistant</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => jumpToHomeSection('contact')}
            className="w-full text-left flex items-center min-h-[44px] px-3 text-sm font-semibold text-ink-950 hover:bg-surface-soft rounded-lg cursor-pointer"
          >
            Contact Us
          </button>
        </nav>
      )}
    </div>
  );
}
