// Shared option lists and validation constants for the profile / account module.
// These are explicit user choices only. Nothing is inferred from name or location.

export const INTEREST_GROUPS = [
  {
    key: 'artForms',
    label: 'Art forms',
    options: ['Classical Dance', 'Folk Dance', 'Classical Music', 'Folk Music', 'Theatre', 'Puppetry', 'Painting', 'Sculpture', 'Photography', 'Textile Arts'],
  },
  {
    key: 'traditions',
    label: 'Classical and folk traditions',
    options: ['Bharatanatyam', 'Odissi', 'Kuchipudi', 'Kathak', 'Manipuri', 'Mohiniyattam', 'Carnatic Music', 'Hindustani Music', 'Baul Music', 'Yakshagana', 'Theyyam', 'Chhau'],
  },
  {
    key: 'literature',
    label: 'Literature',
    options: ['Classical Literature', 'Regional Poetry', 'Folk Tales', 'Modern Fiction', 'Essays and Criticism', 'Oral Traditions'],
  },
  {
    key: 'historyHeritage',
    label: 'History and heritage',
    options: ['Temple Architecture', 'Fort and Palace Heritage', 'Stepwells and Water Heritage', 'Ancient Civilisations', 'Museum Studies', 'Conservation', 'Heritage Walks'],
  },
  {
    key: 'festivals',
    label: 'Festivals and celebrations',
    options: ['Diwali', 'Holi', 'Onam', 'Pongal', 'Durga Puja', 'Bihu', 'Hornbill Festival', 'Harvest Festivals', 'Temple Festivals'],
  },
  {
    key: 'performingArts',
    label: 'Performing arts',
    options: ['Stage Performance', 'Music Concerts', 'Dance Festivals', 'Theatre Festivals', 'Film and Cinema', 'Storytelling'],
  },
  {
    key: 'museums',
    label: 'Museums and exhibitions',
    options: ['Art Exhibitions', 'Craft Exhibitions', 'History Museums', 'Folk Art Galleries', 'Textile Collections'],
  },
  {
    key: 'globalExperiences',
    label: 'Global cultural experiences',
    options: ['Diaspora Events', 'International Festivals', 'Cultural Exchanges', 'Global Exhibitions', 'Travel and Heritage'],
  },
] as const;

export type InterestGroupKey = (typeof INTEREST_GROUPS)[number]['key'];

export const PREFERRED_LANGUAGES = [
  'English', 'Hindi', 'Tamil', 'Bengali', 'Assamese', 'Kannada', 'Malayalam', 'Telugu', 'Marathi', 'Gujarati', 'Odia', 'Punjabi', 'Urdu', 'Sanskrit', 'Kashmiri', 'Konkani',
];

export const INDIAN_STATES_AND_REGIONS = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry', 'Andaman & Nicobar Islands', 'Chandigarh', 'Dadra & Nagar Haveli and Daman & Diu', 'Lakshadweep', 'North-East India', 'South India', 'North India', 'East India', 'West India', 'Central India',
];

export const COUNTRIES = [
  'India', 'United States', 'Canada', 'United Kingdom', 'Australia', 'United Arab Emirates', 'Singapore', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Italy', 'Spain', 'Sweden', 'Norway', 'Denmark', 'Ireland', 'New Zealand', 'South Africa', 'Kenya', 'Japan', 'Malaysia', 'Thailand', 'Indonesia', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain', 'Nepal', 'Sri Lanka', 'Bangladesh', 'Pakistan', 'Mauritius', 'Fiji', 'Trinidad and Tobago',
];

export const TIME_ZONES = [
  'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Vancouver', 'Australia/Sydney', 'Pacific/Auckland', 'UTC',
];

export const NEWSLETTERS = [
  { id: 'weekly', name: 'Expressions of India Weekly', description: 'The week\'s best guides, events and cultural notes in one email.' },
  { id: 'heritage', name: 'Indian Heritage & Traditions', description: 'Architecture, craft, rituals and the people who keep them alive.' },
  { id: 'arts-digest', name: 'Arts and Culture Digest', description: 'Music, dance, theatre and visual arts from across India and the diaspora.' },
  { id: 'festivals', name: 'Festivals and Celebrations', description: 'What is being celebrated, where, and why it matters.' },
  { id: 'global-events', name: 'Global Indian Events', description: 'Upcoming concerts, exhibitions and festivals near your preferred cities.' },
  { id: 'global-culture', name: 'Global Cultural Experiences', description: 'Cultural events and experiences from around the world.' },
  { id: 'personalized', name: 'Personalized Weekly Digest', description: 'A weekly selection shaped by the interests you choose.' },
] as const;

export const NEWSLETTER_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const;

export const NOTIFICATION_TYPES = [
  { key: 'newStories', label: 'New stories from followed topics', description: 'When a new guide matches a topic or region you follow.' },
  { key: 'newEvents', label: 'New events in preferred cities', description: 'New cultural events in the locations you choose.' },
  { key: 'eventReminders', label: 'Event reminders', description: 'A reminder before saved or interested events. Sent only with your consent.' },
  { key: 'newsletter', label: 'Newsletter notifications', description: 'When a new newsletter issue is ready.' },
  { key: 'followedUpdates', label: 'Followed artist and institution updates', description: 'Updates from organisers, venues and institutions you follow.' },
  { key: 'productAnnouncements', label: 'Product announcements', description: 'News about new Expressions of India features.' },
] as const;

export type NotificationTypeKey = (typeof NOTIFICATION_TYPES)[number]['key'];

export const FOLLOW_KINDS = ['topic', 'category', 'region', 'artist', 'institution', 'organizer', 'venue'] as const;
export type FollowKind = (typeof FOLLOW_KINDS)[number];

export const CONSENT_KINDS = ['newsletter', 'notifications', 'personalization', 'analytics'] as const;

export const ALL_INTEREST_OPTIONS = INTEREST_GROUPS.flatMap((g) => [...g.options]);
export const ALL_CATEGORY_OPTIONS = [
  'MUSIC', 'PERFORMING ARTS', 'HANDLOOM & TEXTILES', 'CRAFT', 'FESTIVALS', 'LIVING HERITAGE', 'ARCHITECTURE', 'FOOD', 'LITERATURE', 'PEOPLE', 'PLACES',
];
