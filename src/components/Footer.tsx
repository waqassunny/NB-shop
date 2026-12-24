import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { ALL_CATEGORIES, OUR_SERVICES } from '../data/catalog';
import { BookCategory, StorePage } from '../types/books';
import { SocialLinksRow } from './SocialLinksRow';

interface FooterProps {
  onSelectCategory: (category: BookCategory) => void;
  onNavigatePage: (page: StorePage) => void;
  onSelectCustomLevel?: (levelId: string) => void;
  onOpenBulkQuote: () => void;
}

type PolicyTopic = 'shipping' | 'returns' | 'about' | null;

const POLICY_COPY: Record<
  Exclude<PolicyTopic, null>,
  { title: string; body: string }
> = {
  shipping: {
    title: 'Shipping & Delivery Policy',
    body: 'Orders placed before 2:00 PM PKT are dispatched the same business day from our North Karachi, Sector 5A/3 shop. Cash on Delivery (COD) is available only inside Pakistan (not internationally) and arrives within 3–5 business days nationwide. Standard delivery charges are Rs. 400 for orders of Rs. 10,000 or below; orders above Rs. 10,000 qualify for free delivery inside Pakistan. For international orders, please contact us on WhatsApp +92 341 2170973.',
  },
  returns: {
    title: '10-Day Return & Exchange Policy',
    body: 'All books supplied by Naimal Book Shop are 100% original editions. If a title arrives damaged in transit or has a printing defect, contact our support desk within 10 days of delivery for a free replacement or exchange.',
  },
  about: {
    title: 'About Naimal Book Shop',
    body: 'Naimal Book Shop (Proprietor: Mr. Waqas Ali) in North Karachi, Sector 5A/3 is a trusted academic, professional, and general book supplier serving universities, colleges, schools, libraries, corporate training centers, and individual readers across Pakistan with direct publisher sourcing and competitive institutional pricing.',
  },
};

export function Footer({
  onSelectCategory,
  onNavigatePage,
  onSelectCustomLevel,
  onOpenBulkQuote,
}: FooterProps) {
  const { headerNav, socialLinks } = useCatalog();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeMessage, setSubscribeMessage] = useState<string | null>(null);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);
  const [policyModal, setPolicyModal] = useState<PolicyTopic>(null);

  const visibleFooterPages = headerNav.items.filter((item) => item.enabled);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || subscribing) return;
    setSubscribing(true);
    setSubscribeError(null);
    try {
      const res = await fetch('/api/catalog/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        alreadySubscribed?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setSubscribeError(data.error || 'Please enter a valid email address.');
        return;
      }
      setSubscribeMessage(
        data.alreadySubscribed
          ? 'You are already subscribed to Naimal Book Shop catalog alerts.'
          : 'Thank you — you are subscribed to Naimal Book Shop catalog alerts.'
      );
      setNewsletterEmail('');
    } catch {
      setSubscribeError('Unable to subscribe right now. Please try again shortly.');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <>
      {/* Newsletter Strip (Black + Yellow + Blue) */}
      <section className="bg-royal-700 text-white border-t border-navy-900">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              Subscribe for New Arrivals &amp; Institutional Catalog Updates
            </h3>
            <p className="text-sm text-blue-100 mt-1">
              Get notified on Cambridge syllabus editions, bulk term discounts, and new titles.
            </p>
          </div>

          {subscribeMessage ? (
            <p className="px-4 py-2.5 bg-ink-950 text-gold-400 text-sm font-semibold rounded-lg">
              {subscribeMessage}
            </p>
          ) : (
            <div className="w-full md:w-auto max-w-md space-y-1.5">
              <form
                onSubmit={(e) => void handleSubscribe(e)}
                className="flex w-full items-stretch rounded-lg overflow-hidden border border-ink-950 bg-surface-elevated"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Newsletter email address"
                  disabled={subscribing}
                  className="flex-1 px-4 py-2.5 text-sm text-ink-950 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="px-5 py-2.5 bg-gold-400 hover:bg-gold-500 disabled:opacity-60 text-ink-950 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {subscribing ? 'Saving...' : 'Subscribe'}
                </button>
              </form>
              {subscribeError && (
                <p className="text-xs font-semibold text-gold-100">{subscribeError}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main Black Bookstore Footer */}
      <footer className="bg-ink-950 text-slate-300">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/aistudio/NE_Logo_e93a059e.webp"
                  alt="Naimal Book Shop logo"
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  className="w-16 h-16 object-contain rounded-2xl bg-white p-1 border border-gold-400/60 shadow-md shrink-0"
                />
                <div>
                  <p className="font-display text-2xl font-bold text-white">Naimal Book Shop</p>
                  <p className="text-xs sm:text-sm font-semibold text-gold-400">
                    Your Trusted Partner for All Your Book Requirements.
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                One-stop destination for academic, professional, Cambridge curriculum, and general
                books with nationwide Cash on Delivery and institutional bulk fulfillment.
              </p>
              <div className="pt-2 text-xs text-slate-300 space-y-1">
                <p>
                  <span className="font-semibold text-gold-400">Proprietor:</span> Mr. Waqas Ali
                </p>
                <p>North Karachi, Sector 5A/3</p>
                <p>
                  Contact:{' '}
                  <a href="tel:+923412170973" className="hover:text-gold-400 font-mono">
                    +92 341 2170973
                  </a>
                </p>
                <p className="text-slate-400">Mon – Sat · 9:00 AM – 7:00 PM PKT</p>
              </div>
              <div className="pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-400 mb-2">
                  Follow Us
                </p>
                <SocialLinksRow items={socialLinks.items} variant="dark" showLabels />
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div>
                <h4 className="text-xs font-bold text-gold-400 tracking-wide mb-3">
                  Book Pages &amp; Levels
                </h4>
                <div className="flex flex-wrap gap-2">
                  {visibleFooterPages.map((item) => {
                    const isStationery = !item.isCustom && item.id === 'stationery';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          item.isCustom
                            ? onSelectCustomLevel?.(item.id)
                            : onNavigatePage(item.id as StorePage)
                        }
                        className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                          isStationery
                            ? 'bg-gold-400 hover:bg-amber-300 font-bold text-ink-950'
                            : 'bg-white/10 hover:bg-gold-400 hover:text-ink-950 font-semibold text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gold-400 tracking-wide mb-3">
                  Shop Categories
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {ALL_CATEGORIES.map((category) => (
                    <li key={category}>
                      <a
                        href="#books"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigatePage('home');
                          onSelectCategory(category);
                          window.setTimeout(() => {
                            document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
                          }, 60);
                        }}
                        className="hover:text-gold-400 transition-colors"
                      >
                        {category}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-2.5">
              <h4 className="text-xs font-bold text-gold-400 tracking-wide mb-4">
                Customer Care
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal('about')}
                    className="hover:text-gold-400 transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal('shipping')}
                    className="hover:text-gold-400 transition-colors cursor-pointer"
                  >
                    Shipping Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal('returns')}
                    className="hover:text-gold-400 transition-colors cursor-pointer"
                  >
                    10-Day Return Policy
                  </button>
                </li>
                <li>
                  <a href="#contact" className="hover:text-gold-400 transition-colors">
                    Contact Support
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('admin')}
                    className="text-gold-400 hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Admin Analytics Login
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold text-gold-400 tracking-wide mb-4">
                Services &amp; Bulk
              </h4>
              <ul className="space-y-2 text-xs">
                {OUR_SERVICES.slice(0, 4).map((service) => (
                  <li key={service.title}>
                    <a href="#services" className="hover:text-gold-400 transition-colors">
                      {service.title}
                    </a>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={onOpenBulkQuote}
                className="mt-2 inline-flex items-center px-4 py-2.5 text-xs font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-colors cursor-pointer"
              >
                Bulk Quotation
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Naimal Book Shop. All rights reserved.</p>
            <p>
              <a href="mailto:naimalenterprices2026@gmail.com" className="hover:text-white">
                naimalenterprices2026@gmail.com
              </a>{' '}
              · +92 341 2170973 · North Karachi, Sector 5A/3
            </p>
          </div>
        </div>
      </footer>

      {/* Store Policy Modal */}
      {policyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg bg-surface-elevated text-ink-950 rounded-2xl border border-blue-200/80 p-6 sm:p-8 card-3d-surface-active">
            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              aria-label="Close policy dialog"
              className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-2xl font-bold pr-8">
              {POLICY_COPY[policyModal].title}
            </h3>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              {POLICY_COPY[policyModal].body}
            </p>
            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              className="mt-6 px-5 py-2.5 text-xs font-bold text-white bg-ink-950 hover:bg-royal-700 rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
