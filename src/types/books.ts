export type StorePage =
  | 'home'
  | 'children'
  | 'olevel'
  | 'alevel'
  | 'university'
  | 'medical'
  | 'novels'
  | 'stationery'
  | 'admin';

export type BookCategory =
  | 'Law Books'
  | 'Business and Management Books'
  | 'Computer Science and IT Books'
  | 'Medical & Nursing Books'
  | 'O Level and A Level Books'
  | 'Cambridge Curriculum Books'
  | 'School and College Textbooks'
  | 'University and Academic Books'
  | 'Novels & Literary Fiction'
  | 'Fiction and Non-Fiction'
  | 'General Knowledge and Reference Books'
  | 'Professional and International Publications'
  | 'Office & Corporate Stationery';

export type AvailabilityStatus = 'In Stock' | 'Bulk Available' | 'On Order';
export type StudyLevel =
  | 'children'
  | 'olevel'
  | 'alevel'
  | 'university'
  | 'medical'
  | 'novels'
  | 'stationery';
export type StationeryGroup =
  | 'Paper & Printing'
  | 'Filing & Archives'
  | 'Writing & Desk'
  | 'Boards & Presentation'
  | 'Corporate Executive';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  studyLevel?: StudyLevel;
  stationeryGroup?: StationeryGroup;
  ageRange?: string;
  publisher: string;
  isbn: string;
  edition: string;
  pages: number;
  binding: 'Hardcover' | 'Paperback';
  pricePkr: number;
  originalPricePkr?: number;
  rating: number;
  reviewCount: number;
  availability: AvailabilityStatus;
  featured?: boolean;
  isNewArrival?: boolean;
  isDealBundle?: boolean;
  coverImage?: string;
  synopsis: string;
  coverPalette: {
    bg: string;
    accent: string;
    text: string;
    motif: 'grid' | 'crest' | 'circuit' | 'wave' | 'column' | 'folio';
  };
}

export interface CategoryHighlight {
  id: string;
  title: string;
  categories: BookCategory[];
  subtitle: string;
  imagePath: string;
  imageAlt: string;
}

export interface ServiceItem {
  number: string;
  title: string;
  description: string;
  audience: string;
}

export interface WhyChooseItem {
  title: string;
  description: string;
  metric: string;
}

export interface CartItem {
  book: BookItem;
  quantity: number;
}

export type AccountType = 'individual' | 'institution';
export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  institutionName?: string;
  phone?: string;
  accountType: AccountType;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AdminRole = 'owner' | 'finance' | 'procurement' | 'sales';
export type StaffRole = Exclude<AdminRole, 'owner'>;

export type AdminSidebarSection =
  | 'overview'
  | 'ledger'
  | 'orders'
  | 'invoices'
  | 'analytics'
  | 'catalog'
  | 'offers'
  | 'flash_sale'
  | 'storefront_promos'
  | 'header_nav'
  | 'social_reviews'
  | 'partners'
  | 'team';

export interface StaffAccount {
  id: string;
  username: string;
  fullName: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'returned';
export type PaymentMethod = 'cash_on_delivery' | 'institutional_invoice';

export interface SalesLedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'sale' | 'return';
  orderRef: string;
  customerName: string;
  bookTitle: string;
  category: string;
  quantity: number;
  grossAmountPkr: number;
  costAmountPkr: number;
  channel: 'Online Store' | 'School Bulk' | 'North Karachi Walk-in';
  notes?: string;
  createdAtMs: number;
}

export interface OrderLineItem {
  bookId: string;
  title: string;
  quantity: number;
  unitPrice: number;
}

export interface BookOrder {
  orderId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  organizationName?: string;
  paymentMethod: PaymentMethod;
  items: OrderLineItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type InstitutionType = 'school' | 'college' | 'university' | 'library' | 'corporate';
export type QuoteStatus = 'submitted' | 'reviewing' | 'quoted' | 'fulfilled';

export interface BulkQuotation {
  quoteId: string;
  userId: string;
  institutionName: string;
  institutionType: InstitutionType;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  categories: string[];
  estimatedCopies: number;
  notes: string;
  status: QuoteStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type InquiryStatus = 'new' | 'responded' | 'closed';

export interface ContactInquiry {
  inquiryId: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt?: unknown;
}

export type PromoTheme = 'royal' | 'emerald' | 'gold' | 'crimson';

export interface PromoPopupConfig {
  enabled: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  discountCode?: string;
  ctaLabel: string;
  targetPage: Exclude<StorePage, 'admin'>;
  accentTheme: PromoTheme;
  imageUrl?: string;
  showFrequency: 'once_per_session' | 'every_visit';
  updatedAtMs?: number;
}

export interface FlashSaleConfig {
  enabled: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  discountLabel: string;
  endDateIso: string;
  bookIds: string[];
  updatedAtMs?: number;
}

export interface MarqueeItem {
  id: string;
  highlight?: string;
  text: string;
  tone: 'gold' | 'blue' | 'plain';
}

export interface AnnouncementMarqueeConfig {
  enabled: boolean;
  whatsappLabel: string;
  items: MarqueeItem[];
}

export interface ComboDealConfig {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  bookIds: string[];
}

export interface GradeBundleConfig {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  itemIds: string[];
}

export interface StorefrontPromosConfig {
  marquee: AnnouncementMarqueeConfig;
  combos: ComboDealConfig[];
  gradeBundles: GradeBundleConfig[];
  updatedAtMs?: number;
}

export type HeaderLevelAccentTone = 'royal' | 'gold' | 'emerald' | 'navy';

export interface HeaderNavLinkConfig {
  id: string;
  label: string;
  shortLabel: string;
  enabled: boolean;
  isCustom: boolean;
  kicker?: string;
  description?: string;
  accentTone?: HeaderLevelAccentTone;
  categories?: BookCategory[];
  bookIds?: string[];
}

export interface HeaderNavConfig {
  items: HeaderNavLinkConfig[];
  updatedAtMs?: number;
}

export type SocialPlatform = 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'whatsapp';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  enabled: boolean;
}

export interface SocialLinksConfig {
  items: SocialLinkItem[];
  updatedAtMs?: number;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  location: string;
  rating: number;
  quote: string;
  verifiedTag?: string;
}

export interface TestimonialsConfig {
  enabled: boolean;
  headline: string;
  subtitle: string;
  items: TestimonialItem[];
  updatedAtMs?: number;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAtIso: string;
}

export type PartnerCrestStyle =
  | 'shield'
  | 'dome'
  | 'laurel'
  | 'starbook'
  | 'pillars'
  | 'diamond'
  | 'compass'
  | 'crown';

export interface ClientPartner {
  id: string;
  name: string;
  shortCode: string;
  location: string;
  scope: string;
  crestStyle: PartnerCrestStyle;
  palette: {
    bg: string;
    ring: string;
    accent: string;
    text: string;
  };
  logoImage?: string;
  isBulkCta?: boolean;
}

// Validation limits synchronized verbatim with firebase-blueprint.json
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  NAME_MIN: 2,
  NAME_MAX: 120,
  EMAIL_MAX: 200,
  INSTITUTION_MAX: 160,
  PHONE_MIN: 6,
  PHONE_MAX: 40,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 400,
  SUBJECT_MIN: 2,
  SUBJECT_MAX: 160,
  NOTES_MIN: 5,
  NOTES_MAX: 1500,
  MAX_ORDER_ITEMS: 25,
  MAX_QUOTE_CATEGORIES: 10,
  MIN_BULK_COPIES: 5,
  MAX_BULK_COPIES: 1000000,
} as const;
