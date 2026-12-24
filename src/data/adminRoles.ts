import type { AdminRole, AdminSidebarSection, StaffRole } from '../types/books';

export interface AdminRoleDefinition {
  role: AdminRole;
  label: string;
  shortLabel: string;
  summary: string;
  rights: string[];
  badgeClass: string;
  defaultSection: AdminSidebarSection;
  allowedSections: AdminSidebarSection[];
}

export const STAFF_ROLES: StaffRole[] = ['finance', 'procurement', 'sales'];

export const ADMIN_ROLE_DEFINITIONS: Record<AdminRole, AdminRoleDefinition> = {
  owner: {
    role: 'owner',
    label: 'Owner (Full Admin)',
    shortLabel: 'Owner',
    summary: 'Complete control over sales, profits, catalog, storefront, and staff accounts.',
    rights: [
      'View & manage all sales, returns, profit margins, and reports',
      'Add, edit, bulk-import, or remove books and pricing',
      'Manage offers, header navigation, partners, and reviews',
      'Create, pause, edit, reset passwords for, or remove staff logins',
    ],
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    defaultSection: 'overview',
    allowedSections: [
      'overview',
      'ledger',
      'orders',
      'invoices',
      'analytics',
      'catalog',
      'offers',
      'flash_sale',
      'storefront_promos',
      'header_nav',
      'social_reviews',
      'partners',
      'team',
    ],
  },
  finance: {
    role: 'finance',
    label: 'Finance Department',
    shortLabel: 'Finance',
    summary: 'Sales totals, profit ledger, monthly/yearly reports, and invoice printing.',
    rights: [
      'View Dashboard KPIs and Monthly / Yearly profit analytics',
      'Record sales/returns and manage entries in the Sales & Profit ledger',
      'Generate and print branded A4 invoices, quotes, and receipts',
      'Cannot edit books, prices, promotions, storefront layout, or staff',
    ],
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    defaultSection: 'overview',
    allowedSections: ['overview', 'ledger', 'invoices', 'analytics'],
  },
  procurement: {
    role: 'procurement',
    label: 'Procurement Department',
    shortLabel: 'Procurement',
    summary: 'Books & stationery catalog, bulk Excel/CSV imports, cover images, and stock.',
    rights: [
      'Add, edit, or remove books and office stationery listings',
      'Upload book covers and bulk-import titles from Excel / CSV sheets',
      'Update availability status (In Stock, Bulk Available, On Order)',
      'Cannot view profit ledger, sales totals, orders, invoices, or staff',
    ],
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    defaultSection: 'catalog',
    allowedSections: ['catalog'],
  },
  sales: {
    role: 'sales',
    label: 'Sales Department',
    shortLabel: 'Sales',
    summary: 'Customer orders, invoices & school quotes, offers, flash sales, and reviews.',
    rights: [
      'View online orders, prepare customer invoices, and print school quotes',
      'Manage Offers Popup, Flash Sale Timer, Marquee & Bundles',
      'Update Social Links, Customer Reviews, Newsletter & Partners',
      'Cannot view net profit margins, wholesale costs, ledger, or staff',
    ],
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    defaultSection: 'invoices',
    allowedSections: [
      'orders',
      'invoices',
      'offers',
      'flash_sale',
      'storefront_promos',
      'social_reviews',
      'partners',
    ],
  },
};

export function isValidAdminRole(value: unknown): value is AdminRole {
  return value === 'owner' || value === 'finance' || value === 'procurement' || value === 'sales';
}

export function isValidStaffRole(value: unknown): value is StaffRole {
  return value === 'finance' || value === 'procurement' || value === 'sales';
}

export function canAccessSection(role: AdminRole, section: AdminSidebarSection): boolean {
  const def = ADMIN_ROLE_DEFINITIONS[role] ?? ADMIN_ROLE_DEFINITIONS.sales;
  return def.allowedSections.includes(section);
}

export function getDefaultSectionForRole(role: AdminRole): AdminSidebarSection {
  return (ADMIN_ROLE_DEFINITIONS[role] ?? ADMIN_ROLE_DEFINITIONS.sales).defaultSection;
}
