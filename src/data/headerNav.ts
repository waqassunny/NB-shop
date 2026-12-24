import type { HeaderNavConfig } from '../types/books.ts';

export const DEFAULT_HEADER_NAV: HeaderNavConfig = {
  items: [
    { id: 'home', label: 'Home', shortLabel: 'Home', enabled: true, isCustom: false },
    {
      id: 'children',
      label: 'Children Books',
      shortLabel: 'Children',
      enabled: true,
      isCustom: false,
    },
    {
      id: 'olevel',
      label: 'O Level Books',
      shortLabel: 'O Level',
      enabled: true,
      isCustom: false,
    },
    {
      id: 'alevel',
      label: 'A Level Books',
      shortLabel: 'A Level',
      enabled: true,
      isCustom: false,
    },
    {
      id: 'university',
      label: 'University Books',
      shortLabel: 'University',
      enabled: true,
      isCustom: false,
    },
    {
      id: 'medical',
      label: 'Medical & Nursing',
      shortLabel: 'Medical & Nursing',
      enabled: true,
      isCustom: false,
    },
    { id: 'novels', label: 'Novels', shortLabel: 'Novels', enabled: true, isCustom: false },
    {
      id: 'stationery',
      label: 'Office Stationery',
      shortLabel: 'Office Stationery',
      enabled: true,
      isCustom: false,
    },
  ],
  updatedAtMs: 0,
};

export const BUILT_IN_HEADER_IDS = new Set(DEFAULT_HEADER_NAV.items.map((item) => item.id));
