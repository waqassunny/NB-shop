import type { SocialLinksConfig, TestimonialsConfig } from '../types/books.ts';

export const DEFAULT_SOCIAL_LINKS: SocialLinksConfig = {
  items: [
    {
      id: 'soc-facebook',
      platform: 'facebook',
      label: 'Facebook',
      handle: 'Naimal Book Shop',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-instagram',
      platform: 'instagram',
      label: 'Instagram',
      handle: '@naimalbookshop',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-tiktok',
      platform: 'tiktok',
      label: 'TikTok',
      handle: '@naimalbookshop',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-youtube',
      platform: 'youtube',
      label: 'YouTube',
      handle: 'Naimal Book Shop',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-whatsapp',
      platform: 'whatsapp',
      label: 'WhatsApp',
      handle: '+92 341 2170973',
      url: 'https://wa.me/923412170973',
      enabled: true,
    },
  ],
  updatedAtMs: 0,
};

export const DEFAULT_TESTIMONIALS: TestimonialsConfig = {
  enabled: true,
  headline: 'Trusted by Parents, Students & Institutions Worldwide',
  subtitle:
    'Feedback from schools, universities, medical students, and families ordering original books from Naimal Book Shop.',
  items: [
    {
      id: 'rev-1',
      name: 'Ayesha Siddiqui',
      role: 'O Level Parent',
      location: 'Karachi, Pakistan',
      rating: 5,
      quote:
        'Received all original Cambridge O Level Physics, Chemistry, and Maths editions within 2 days. Prices were lower than local market and packing was spotless.',
      verifiedTag: 'Verified COD Order',
    },
    {
      id: 'rev-2',
      name: 'Dr. Hamza Farooq',
      role: 'MBBS / Nursing Coordinator',
      location: 'Lahore, Pakistan',
      rating: 5,
      quote:
        'Ordered Gray’s Anatomy and Potter & Perry Nursing sets for our nursing students. Mr. Waqas Ali delivered authentic editions with a proper institutional invoice.',
      verifiedTag: 'Bulk School Supply',
    },
    {
      id: 'rev-3',
      name: 'Salma Rahman',
      role: 'School Administrator',
      location: 'Jeddah, Saudi Arabia',
      rating: 5,
      quote:
        'Coordinating syllabus books internationally used to be difficult until we worked with Naimal Book Shop. Fast WhatsApp updates and reliable overseas dispatch.',
      verifiedTag: 'International Order',
    },
    {
      id: 'rev-4',
      name: 'Zainab Tariq',
      role: 'Urdu & English Reader',
      location: 'Islamabad, Pakistan',
      rating: 5,
      quote:
        'My Peer-e-Kamil and Aab-e-Hayat collector copies arrived in perfect hardcover condition with free delivery above Rs. 10,000. Highly recommended!',
      verifiedTag: 'Novels Collector',
    },
  ],
  updatedAtMs: 0,
};
