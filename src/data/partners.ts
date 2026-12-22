import type { ClientPartner, PartnerCrestStyle } from '../types/books';

export const PARTNER_PALETTE_PRESETS: {
  id: string;
  label: string;
  palette: ClientPartner['palette'];
}[] = [
  {
    id: 'navy-gold',
    label: 'Navy & Gold',
    palette: { bg: '#0b1f44', ring: '#facc15', accent: '#1d4ed8', text: '#ffffff' },
  },
  {
    id: 'royal-gold',
    label: 'Royal Blue',
    palette: { bg: '#1d4ed8', ring: '#facc15', accent: '#0b1f44', text: '#ffffff' },
  },
  {
    id: 'black-gold',
    label: 'Black & Gold',
    palette: { bg: '#09090b', ring: '#facc15', accent: '#1d4ed8', text: '#facc15' },
  },
  {
    id: 'emerald',
    label: 'Emerald Green',
    palette: { bg: '#065f46', ring: '#facc15', accent: '#10b981', text: '#ffffff' },
  },
  {
    id: 'gold-dark',
    label: 'Gold & Ink',
    palette: { bg: '#facc15', ring: '#09090b', accent: '#1d4ed8', text: '#09090b' },
  },
];

export const PARTNER_CREST_STYLES: { value: PartnerCrestStyle; label: string }[] = [
  { value: 'starbook', label: 'Star Book' },
  { value: 'shield', label: 'Shield' },
  { value: 'dome', label: 'Campus Dome' },
  { value: 'laurel', label: 'Laurel' },
  { value: 'crown', label: 'Crown' },
  { value: 'pillars', label: 'Pillars' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'compass', label: 'Compass' },
];

export const DEFAULT_PARTNERS: ClientPartner[] = [
  {
    id: 'pisj',
    name: 'Pakistan International School Jeddah',
    shortCode: 'PISJ',
    location: 'Jeddah, Saudi Arabia',
    scope: 'Cambridge & International Textbooks',
    crestStyle: 'starbook',
    palette: {
      bg: '#0b1f44',
      ring: '#facc15',
      accent: '#1d4ed8',
      text: '#ffffff',
    },
  },
  {
    id: 'indus-uni',
    name: 'Indus University',
    shortCode: 'IU',
    location: 'Karachi, Pakistan',
    scope: 'Engineering, IT & Management Volumes',
    crestStyle: 'dome',
    palette: {
      bg: '#1d4ed8',
      ring: '#facc15',
      accent: '#0b1f44',
      text: '#ffffff',
    },
  },
  {
    id: 'beaconhouse',
    name: 'Beaconhouse School',
    shortCode: 'BSS',
    location: 'Nationwide Campus Network',
    scope: 'O & A Level Syllabus Bundles',
    crestStyle: 'shield',
    palette: {
      bg: '#09090b',
      ring: '#facc15',
      accent: '#1d4ed8',
      text: '#facc15',
    },
  },
  {
    id: 'al-hameed',
    name: 'Al Hameed School',
    shortCode: 'AHS',
    location: 'Karachi, Pakistan',
    scope: 'Primary, Secondary & Islamic Studies',
    crestStyle: 'laurel',
    palette: {
      bg: '#153570',
      ring: '#facc15',
      accent: '#2563eb',
      text: '#ffffff',
    },
  },
  {
    id: 'commander-schooling',
    name: 'Commander Schooling System',
    shortCode: 'CSS',
    location: 'Karachi, Pakistan',
    scope: 'Complete Term Textbooks & Guides',
    crestStyle: 'crown',
    palette: {
      bg: '#0b1f44',
      ring: '#facc15',
      accent: '#eab308',
      text: '#ffffff',
    },
  },
  {
    id: 'city-school',
    name: 'The City School',
    shortCode: 'TCS',
    location: 'Regional Campuses',
    scope: 'Cambridge Primary & O Level Sets',
    crestStyle: 'pillars',
    palette: {
      bg: '#1d4ed8',
      ring: '#ffffff',
      accent: '#facc15',
      text: '#ffffff',
    },
  },
  {
    id: 'fast-nu',
    name: 'FAST National University',
    shortCode: 'NUCES',
    location: 'Karachi & Islamabad',
    scope: 'Computer Science & Research Editions',
    crestStyle: 'diamond',
    palette: {
      bg: '#09090b',
      ring: '#1d4ed8',
      accent: '#facc15',
      text: '#ffffff',
    },
  },
  {
    id: 'and-more',
    name: 'And Many More Institutions',
    shortCode: '500+',
    location: 'Schools, Colleges & Libraries',
    scope: 'Nationwide & Overseas Bulk Supply',
    crestStyle: 'compass',
    palette: {
      bg: '#facc15',
      ring: '#09090b',
      accent: '#1d4ed8',
      text: '#09090b',
    },
    isBulkCta: true,
  },
];
