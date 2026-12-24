import type { StorefrontPromosConfig } from '../types/books';

export const DEFAULT_STOREFRONT_PROMOS: StorefrontPromosConfig = {
  marquee: {
    enabled: true,
    whatsappLabel: 'WhatsApp: +92 341 2170973',
    items: [
      {
        id: 'mq-delivery',
        highlight: 'Free Nationwide Delivery',
        text: 'on orders above Rs. 10,000',
        tone: 'gold',
      },
      {
        id: 'mq-cambridge',
        highlight: '2026 Stock Live:',
        text: 'Cambridge O & A Level Original Editions',
        tone: 'blue',
      },
      {
        id: 'mq-novels',
        highlight: 'Novels Restocked:',
        text: 'Peer-e-Kamil, Aab-e-Hayat, Jannat Ke Pattay & More',
        tone: 'gold',
      },
      {
        id: 'mq-cod',
        text: 'COD Available Inside Pakistan Only (Not International) · Delivery Rs. 400',
        tone: 'plain',
      },
      {
        id: 'mq-bulk',
        highlight: 'School Bulk Supply:',
        text: 'Special Institutional Discounts · Call / WhatsApp +92 341 2170973',
        tone: 'gold',
      },
    ],
  },
  combos: [
    {
      id: 'combo-umera',
      tag: 'Novels Duo',
      title: 'Peer-e-Kamil + Aab-e-Hayat',
      subtitle: 'Umera Ahmed’s complete iconic saga — two bestselling paperback editions together.',
      bookIds: ['bk-novel-peer', 'bk-novel-aab-e-hayat'],
    },
    {
      id: 'combo-olevel-science',
      tag: 'Cambridge Set',
      title: 'O Level Science Trio',
      subtitle: 'Core Mathematics (4024), Physics (5054) & Chemistry (5070) for exam readiness.',
      bookIds: ['bk-olevel-math', 'bk-olevel-physics', 'bk-olevel-chem'],
    },
    {
      id: 'combo-nursing-starter',
      tag: 'Medical & BSN',
      title: 'BSN Nursing Starter Kit',
      subtitle: 'Potter & Perry Fundamentals, Brunner & Suddarth, and Bates Physical Exam guide.',
      bookIds: ['bk-nurse-potter', 'bk-nurse-brunner', 'bk-nurse-bates'],
    },
    {
      id: 'combo-urdu-bestsellers',
      tag: 'Reader Favorite',
      title: 'Jannat Ke Pattay + Namal',
      subtitle: 'Two fan-favorite Nemrah Ahmed novels packed together for binge reading or gifting.',
      bookIds: ['bk-novel-jannat', 'bk-novel-namal'],
    },
  ],
  gradeBundles: [
    {
      id: 'grade-olevel',
      label: 'Cambridge O Level Pack',
      shortLabel: 'O Level',
      description: 'Essential O Level core textbooks paired with classroom pens & registers.',
      itemIds: [
        'bk-olevel-math',
        'bk-olevel-physics',
        'bk-olevel-chem',
        'bk-olevel-cs',
        'st-desk-gel-pens',
        'st-exec-register-pack',
      ],
    },
    {
      id: 'grade-alevel',
      label: 'Cambridge A Level Pack',
      shortLabel: 'A Level',
      description: 'Complete AS & A Level science and mathematics coursebooks plus ring files.',
      itemIds: [
        'bk-alevel-math',
        'bk-alevel-physics',
        'bk-alevel-chem',
        'bk-alevel-bio',
        'st-desk-gel-pens',
        'st-filing-ring-clear',
      ],
    },
    {
      id: 'grade-nursing',
      label: 'BSN Nursing & Medical Pack',
      shortLabel: 'BSN Nursing',
      description: 'Clinical reference books paired with study sticky notes & executive diary.',
      itemIds: [
        'bk-nurse-potter',
        'bk-nurse-brunner',
        'bk-nurse-bates',
        'bk-med-gray-anatomy',
        'st-desk-sticky-notes',
        'st-exec-diary-set',
      ],
    },
    {
      id: 'grade-junior',
      label: 'Junior & Grade 1–8 Pack',
      shortLabel: 'Grade 1–8',
      description: 'Cambridge Primary learning books, phonics, and classroom marker essentials.',
      itemIds: [
        'bk-child-cambridge',
        'bk-child-phonics',
        'bk-child-wonder',
        'bk-cambridge-primary',
        'st-desk-gel-pens',
        'st-board-markers-pack',
      ],
    },
  ],
  updatedAtMs: 0,
};
