// Revenue settings for Expressions of India.
// All paid options are optional. Set the NEXT_PUBLIC_* values in the hosting
// environment to switch them on. Without them, buttons fall back to email.

export const revenue = {
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@expressionsofindia.com',
  sponsorEmail: process.env.NEXT_PUBLIC_SPONSOR_EMAIL || 'sponsors@expressionsofindia.com',
  donationUrl: process.env.NEXT_PUBLIC_DONATION_URL || 'https://rzp.io/rzp/NLLocRH9',
  membershipUrl: process.env.NEXT_PUBLIC_MEMBERSHIP_URL || 'https://rzp.io/rzp/qda8cjLP',
  storeUrl: process.env.NEXT_PUBLIC_STORE_URL || '',
  amazonTag: process.env.NEXT_PUBLIC_AMAZON_TAG || '',
  adsenseClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '',
};

export const mailto = (to: string, subject: string, body = '') => {
  const params = [`subject=${encodeURIComponent(subject)}`];
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${to}?${params.join('&')}`;
};

export const topicWords = (slug: string) => slug.replace(/-/g, ' ');

export const bookSearchUrl = (slug: string) => {
  const base = `https://www.amazon.in/s?k=${encodeURIComponent(topicWords(slug) + ' India')}`;
  return revenue.amazonTag ? `${base}&tag=${encodeURIComponent(revenue.amazonTag)}` : base;
};

export const tourSearchUrl = (slug: string) =>
  `https://www.getyourguide.com/s/?q=${encodeURIComponent(topicWords(slug) + ' India')}`;

export interface MembershipTier {
  name: string;
  price: string;
  period: string;
  perks: string[];
}

export const membershipTiers: MembershipTier[] = [
  {
    name: 'Supporter',
    price: '₹149',
    period: 'per month',
    perks: ['Ad-free reading', 'Monthly editor’s letter', 'Early access to new guides'],
  },
  {
    name: 'Patron',
    price: '₹499',
    period: 'per month',
    perks: ['All Supporter benefits', 'Your name in the supporters list', 'Invites to online talks and walks'],
  },
];

export interface DigitalProduct {
  title: string;
  format: string;
  price: string;
  description: string;
}

export const digitalProducts: DigitalProduct[] = [
  {
    title: 'The EOI festival calendar 2027',
    format: 'PDF download',
    price: '₹199',
    description: 'A month-by-month guide to festivals across India, with dates, places and a short note on what to see and why it matters.',
  },
  {
    title: 'The field guide to Indian craft',
    format: 'E-book (PDF)',
    price: '₹299',
    description: 'Fifty craft traditions in one volume: where they live, how they are made, and the people keeping them alive.',
  },
  {
    title: 'Cover photo pack',
    format: '25 print-ready photos',
    price: '₹499',
    description: 'A curated set of images from EOI guides, with credit details for personal and classroom use.',
  },
];

export interface EventItem {
  title: string;
  date: string;
  place: string;
  format: string;
  details: string;
  link?: string;
}

export const upcomingEvents: EventItem[] = [];

export interface DirectoryListing {
  name: string;
  place: string;
  category: string;
  note: string;
  url?: string;
}

export const directoryListings: DirectoryListing[] = [];
