// Account, profile and personalization store.
// Every account record is stored in the managed MySQL database through Prisma
// (see prisma/schema.prisma). The loader builds the public account record shape
// from the normalised tables, and every save writes the record back in one
// transaction. Every mutation runs server-side after authentication. Private data
// is never exposed through public pages.

import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from '@/lib/db';
import type { Prisma } from '@/generated/prisma/client';
import { libraryBySlug } from '@/lib/library';
import { worldEventBySlug } from '@/lib/events';
import {
  ALL_CATEGORY_OPTIONS,
  COUNTRIES,
  FOLLOW_KINDS,
  INDIAN_STATES_AND_REGIONS,
  INTEREST_GROUPS,
  NEWSLETTERS,
  NEWSLETTER_FREQUENCIES,
  NOTIFICATION_TYPES,
  PREFERRED_LANGUAGES,
  TIME_ZONES,
  type FollowKind,
  type NotificationTypeKey,
} from '@/lib/account-options';

const scrypt = promisify(scryptCb);

export class AccountError extends Error {
  status: number;
  code: string;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export type InterestMap = Record<string, string[]>;

export interface LinkedAccount {
  provider: string;
  providerAccountId: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
  connectedAt: string;
}

export interface ProfileData {
  firstName: string;
  lastName: string;
  displayName: string;
  photoUrl: string;
  bio: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  timeZone: string;
  preferredLanguages: string[];
  regions: string[];
  interests: InterestMap;
}

export interface PreferenceData {
  language: string;
  dateFormat: 'DMY' | 'MDY' | 'YMD';
  timeFormat: '12h' | '24h';
  theme: 'light' | 'dark' | 'system';
  contentDisplay: 'comfortable' | 'compact';
  personalizationEnabled: boolean;
  readingHistoryEnabled: boolean;
  profileVisibility: 'private' | 'public';
  publicMagazinesDefault: boolean;
}

export interface FollowItem {
  kind: FollowKind;
  slug: string;
  label: string;
  createdAt: string;
}

export interface SavedStory {
  slug: string;
  collectionId: string | null;
  savedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface MagazineRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  visibility: 'PRIVATE' | 'UNLISTED' | 'PUBLIC';
  items: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RegisteredEvent {
  slug: string;
  note: string;
  registeredAt: string;
}

export interface PreferredLocation {
  city: string;
  country: string;
}

export interface NewsletterData {
  subscribed: boolean;
  newsletters: string[];
  categories: string[];
  regions: string[];
  language: string;
  frequency: (typeof NEWSLETTER_FREQUENCIES)[number];
  emailPreferences: boolean;
  consentedAt: string | null;
  audit: { at: string; action: string; detail: string }[];
}

export interface NotificationPrefs {
  newStories: boolean;
  newEvents: boolean;
  eventReminders: boolean;
  newsletter: boolean;
  followedUpdates: boolean;
  productAnnouncements: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
}

export interface ConsentRecord {
  kind: string;
  granted: boolean;
  grantedAt: string | null;
  withdrawnAt: string | null;
  updatedAt: string;
}

export interface ReadingHistoryItem {
  slug: string;
  viewedAt: string;
}

export interface AuditItem {
  at: string;
  action: string;
  detail: string;
}

export interface UserAccountRecord {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  image: string | null;
  passwordHash: string | null;
  role: 'READER' | 'EDITOR' | 'ADMIN';
  status: 'active' | 'suspended';
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
  accounts: LinkedAccount[];
  profile: ProfileData;
  preferences: PreferenceData;
  follows: FollowItem[];
  savedStories: SavedStory[];
  collections: Collection[];
  magazines: MagazineRecord[];
  savedEvents: string[];
  interestedEvents: string[];
  registeredEvents: RegisteredEvent[];
  followedOrganizers: string[];
  followedVenues: string[];
  preferredLocations: PreferredLocation[];
  newsletter: NewsletterData;
  notificationPrefs: NotificationPrefs;
  notifications: NotificationItem[];
  consents: ConsentRecord[];
  readingHistory: ReadingHistoryItem[];
  auditLog: AuditItem[];
}

export interface AccountIndexEntry {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: 'READER' | 'EDITOR' | 'ADMIN';
  status: 'active' | 'suspended' | 'deleted';
  createdAt: string;
  deletedAt?: string;
  accounts: { provider: string; providerAccountId: string }[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((v) => v.trim().toLowerCase())
  .filter(Boolean);

const nowIso = () => new Date().toISOString();

let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function parseList<T>(value: string | null | undefined): T[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function metaDetail(value: unknown): string {
  if (value === null || value === undefined) return '';
  let parsed: unknown = value;
  if (typeof parsed === 'string') {
    const raw = parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  if (parsed && typeof parsed === 'object' && 'detail' in (parsed as Record<string, unknown>)) {
    const detail = (parsed as Record<string, unknown>).detail;
    return typeof detail === 'string' ? detail : '';
  }
  return '';
}

const dateOrNull = (value: Date | null | undefined) => (value ? value.toISOString() : null);

export function newId() {
  return randomBytes(12).toString('hex');
}

function emptyInterests(): InterestMap {
  const interests: InterestMap = {};
  for (const group of INTEREST_GROUPS) interests[group.key] = [];
  return interests;
}

function emptyNewsletter(): NewsletterData {
  return {
    subscribed: false,
    newsletters: [],
    categories: [],
    regions: [],
    language: 'en',
    frequency: 'weekly',
    emailPreferences: false,
    consentedAt: null,
    audit: [],
  };
}

function emptyNotificationPrefs(): NotificationPrefs {
  return {
    newStories: true,
    newEvents: true,
    eventReminders: false,
    newsletter: false,
    followedUpdates: false,
    productAnnouncements: false,
  };
}

function emptyProfile(email: string, name: string | null): ProfileData {
  const parts = (name || '').trim().split(/\s+/);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
    displayName: name || '',
    photoUrl: '',
    bio: '',
    dateOfBirth: '',
    gender: '',
    email,
    phone: '',
    country: '',
    state: '',
    city: '',
    timeZone: '',
    preferredLanguages: [],
    regions: [],
    interests: emptyInterests(),
  };
}

function emptyRecord(input: {
  email: string;
  name?: string | null;
  image?: string | null;
  emailVerified?: boolean;
  provider?: string;
  providerAccountId?: string;
  role?: 'READER' | 'EDITOR' | 'ADMIN';
}): UserAccountRecord {
  const ts = nowIso();
  const role = input.role ?? (ADMIN_EMAILS.includes(input.email.toLowerCase()) ? 'ADMIN' : 'READER');
  return {
    id: newId(),
    email: input.email,
    emailVerified: input.emailVerified ?? false,
    name: input.name ?? null,
    image: input.image ?? null,
    passwordHash: null,
    role,
    status: 'active',
    tokenVersion: 1,
    createdAt: ts,
    updatedAt: ts,
    accounts: input.provider
      ? [{ provider: input.provider, providerAccountId: input.providerAccountId || '', email: input.email, displayName: input.name || undefined, photoUrl: input.image || undefined, connectedAt: ts }]
      : [],
    profile: emptyProfile(input.email, input.name ?? null),
    preferences: {
      language: 'en',
      dateFormat: 'DMY',
      timeFormat: '12h',
      theme: 'system',
      contentDisplay: 'comfortable',
      personalizationEnabled: true,
      readingHistoryEnabled: true,
      profileVisibility: 'private',
      publicMagazinesDefault: false,
    },
    follows: [],
    savedStories: [],
    collections: [],
    magazines: [],
    savedEvents: [],
    interestedEvents: [],
    registeredEvents: [],
    followedOrganizers: [],
    followedVenues: [],
    preferredLocations: [],
    newsletter: emptyNewsletter(),
    notificationPrefs: emptyNotificationPrefs(),
    notifications: [],
    consents: [],
    readingHistory: [],
    auditLog: [],
  };
}

// ---- Database mapping -----------------------------------------------------

async function loadRecord(userId: string): Promise<UserAccountRecord | null> {
  if (!userId || !/^[a-zA-Z0-9_-]+$/.test(userId)) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      socialAccounts: { orderBy: { createdAt: 'asc' } },
      profile: true,
      displayPref: true,
      interests: true,
      accountFollows: { orderBy: { createdAt: 'asc' } },
      savedStories: { orderBy: { savedAt: 'desc' } },
      collections: { orderBy: { createdAt: 'asc' } },
      magazines: { orderBy: { createdAt: 'asc' } },
      registeredEvents: { orderBy: { registeredAt: 'asc' } },
      notificationPref: true,
      notifications: { orderBy: { createdAt: 'desc' } },
      preferredLocations: { orderBy: { createdAt: 'asc' } },
      consents: { orderBy: { createdAt: 'asc' } },
      newsletterSubs: { orderBy: { createdAt: 'asc' } },
      auditEntries: { where: { entityType: 'User' }, orderBy: { createdAt: 'asc' } },
      eventActivity: { orderBy: { createdAt: 'asc' } },
      storyViews: { orderBy: { viewedAt: 'desc' } },
    },
  });
  if (!user || user.status === 'deleted') return null;

  const profile = user.profile;
  const interests = emptyInterests();
  for (const row of user.interests) {
    if (!interests[row.groupKey]) interests[row.groupKey] = [];
    if (!interests[row.groupKey].includes(row.value)) interests[row.groupKey].push(row.value);
  }
  const pref = user.displayPref;
  const notif = user.notificationPref;
  const nlRow = user.newsletterSubs[0];
  const activity = (kind: string) => user.eventActivity.filter((a) => a.kind === kind).map((a) => a.value);
  const frequency = NEWSLETTER_FREQUENCIES.includes((nlRow?.frequency || '') as NewsletterData['frequency'])
    ? (nlRow!.frequency as NewsletterData['frequency'])
    : 'weekly';

  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    name: user.name,
    image: user.image,
    passwordHash: user.passwordHash,
    role: user.role,
    status: user.status === 'suspended' ? 'suspended' : 'active',
    tokenVersion: pref?.tokenVersion ?? 1,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    accounts: user.socialAccounts.map((a) => ({
      provider: a.provider,
      providerAccountId: a.providerAccountId,
      email: a.email ?? undefined,
      displayName: a.displayName ?? undefined,
      photoUrl: a.photoUrl ?? undefined,
      connectedAt: a.createdAt.toISOString(),
    })),
    profile: {
      firstName: profile?.firstName ?? '',
      lastName: profile?.lastName ?? '',
      displayName: profile?.displayName ?? '',
      photoUrl: profile?.photoUrl ?? '',
      bio: profile?.biography ?? '',
      dateOfBirth: profile?.dateOfBirth ? profile.dateOfBirth.toISOString().slice(0, 10) : '',
      gender: profile?.gender ?? '',
      email: profile?.email ?? user.email,
      phone: profile?.phone ?? '',
      country: profile?.country ?? '',
      state: profile?.state ?? '',
      city: profile?.city ?? '',
      timeZone: profile?.timeZone ?? '',
      preferredLanguages: parseList<string>(profile?.preferredLanguages),
      regions: parseList<string>(profile?.regions),
      interests,
    },
    preferences: {
      language: pref?.language ?? 'en',
      dateFormat: (pref?.dateFormat ?? 'DMY') as PreferenceData['dateFormat'],
      timeFormat: (pref?.timeFormat ?? '12h') as PreferenceData['timeFormat'],
      theme: (pref?.theme ?? 'system') as PreferenceData['theme'],
      contentDisplay: (pref?.contentDisplay ?? 'comfortable') as PreferenceData['contentDisplay'],
      personalizationEnabled: pref?.personalizationEnabled ?? true,
      readingHistoryEnabled: pref?.readingHistoryEnabled ?? true,
      profileVisibility: (pref?.profileVisibility ?? 'private') as PreferenceData['profileVisibility'],
      publicMagazinesDefault: pref?.publicMagazinesDefault ?? false,
    },
    follows: user.accountFollows.map((f) => ({
      kind: f.kind as FollowKind,
      slug: f.slug,
      label: f.label ?? f.slug,
      createdAt: f.createdAt.toISOString(),
    })),
    savedStories: user.savedStories.map((s) => ({
      slug: s.storySlug,
      collectionId: s.collectionId,
      savedAt: s.savedAt.toISOString(),
    })),
    collections: user.collections.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description ?? '',
      createdAt: c.createdAt.toISOString(),
    })),
    magazines: user.magazines.map((m) => ({
      id: m.id,
      slug: m.slug,
      title: m.title,
      description: m.description ?? '',
      coverUrl: m.coverUrl ?? '',
      visibility: m.visibility as MagazineRecord['visibility'],
      items: parseList<string>(m.storySlugs),
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    })),
    savedEvents: activity('saved'),
    interestedEvents: activity('interested'),
    registeredEvents: user.registeredEvents.map((r) => ({
      slug: r.eventSlug,
      note: r.note ?? '',
      registeredAt: r.registeredAt.toISOString(),
    })),
    followedOrganizers: activity('organizer'),
    followedVenues: activity('venue'),
    preferredLocations: user.preferredLocations.map((l) => ({ city: l.city ?? '', country: l.country ?? '' })),
    newsletter: nlRow
      ? {
          subscribed: nlRow.subscribed,
          newsletters: parseList<string>(nlRow.newsletters),
          categories: parseList<string>(nlRow.categories),
          regions: parseList<string>(nlRow.regions),
          language: nlRow.language ?? 'en',
          frequency,
          emailPreferences: nlRow.emailPreferences,
          consentedAt: dateOrNull(nlRow.consentedAt),
          audit: parseList<AuditItem>(nlRow.audit),
        }
      : emptyNewsletter(),
    notificationPrefs: notif
      ? {
          newStories: notif.newStories,
          newEvents: notif.newEvents,
          eventReminders: notif.eventReminders,
          newsletter: notif.newsletter,
          followedUpdates: notif.followedUpdates,
          productAnnouncements: notif.productAnnouncements,
        }
      : emptyNotificationPrefs(),
    notifications: user.notifications.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body ?? '',
      href: n.href ?? '',
      createdAt: n.createdAt.toISOString(),
      read: n.read,
    })),
    consents: user.consents.map((c) => ({
      kind: c.kind,
      granted: c.granted,
      grantedAt: dateOrNull(c.grantedAt),
      withdrawnAt: dateOrNull(c.withdrawnAt),
      updatedAt: c.updatedAt.toISOString(),
    })),
    readingHistory: user.storyViews.map((h) => ({ slug: h.storySlug, viewedAt: h.viewedAt.toISOString() })),
    auditLog: user.auditEntries.map((a) => ({ at: a.createdAt.toISOString(), action: a.action, detail: metaDetail(a.metadata) })),
  };
}

async function saveRecord(rec: UserAccountRecord) {
  const now = new Date();
  rec.updatedAt = now.toISOString();
  const p = rec.profile;
  const profileFields = {
    firstName: p.firstName || null,
    lastName: p.lastName || null,
    displayName: p.displayName || null,
    photoUrl: p.photoUrl || null,
    email: p.email || null,
    country: p.country || null,
    state: p.state || null,
    city: p.city || null,
    preferredLanguage: p.preferredLanguages[0] || null,
    preferredLanguages: JSON.stringify(p.preferredLanguages),
    regions: JSON.stringify(p.regions),
    timeZone: p.timeZone || null,
    dateOfBirth: p.dateOfBirth ? new Date(`${p.dateOfBirth}T00:00:00.000Z`) : null,
    gender: p.gender || null,
    phone: p.phone || null,
    biography: p.bio || null,
  };
  const pref = rec.preferences;
  const prefFields = {
    language: pref.language,
    dateFormat: pref.dateFormat,
    timeFormat: pref.timeFormat,
    theme: pref.theme,
    contentDisplay: pref.contentDisplay,
    personalizationEnabled: pref.personalizationEnabled,
    readingHistoryEnabled: pref.readingHistoryEnabled,
    profileVisibility: pref.profileVisibility,
    publicMagazinesDefault: pref.publicMagazinesDefault,
    tokenVersion: rec.tokenVersion,
  };
  const np = rec.notificationPrefs;
  const npFields = {
    newStories: np.newStories,
    newEvents: np.newEvents,
    eventReminders: np.eventReminders,
    newsletter: np.newsletter,
    followedUpdates: np.followedUpdates,
    productAnnouncements: np.productAnnouncements,
  };
  const nl = rec.newsletter;
  const interestRows = Object.entries(p.interests).flatMap(([groupKey, values]) =>
    values.map((value) => ({ userId: rec.id, groupKey, value })),
  );
  const activityRows = [
    ...rec.savedEvents.map((value) => ({ userId: rec.id, kind: 'saved', value })),
    ...rec.interestedEvents.map((value) => ({ userId: rec.id, kind: 'interested', value })),
    ...rec.followedOrganizers.map((value) => ({ userId: rec.id, kind: 'organizer', value })),
    ...rec.followedVenues.map((value) => ({ userId: rec.id, kind: 'venue', value })),
  ];

  await db.$transaction(async (tx) => {
    const userFields = {
      email: rec.email,
      emailVerified: rec.emailVerified,
      status: rec.status,
      name: rec.name,
      image: rec.image,
      passwordHash: rec.passwordHash,
      role: rec.role,
      updatedAt: now,
    };
    await tx.user.upsert({
      where: { id: rec.id },
      create: { id: rec.id, ...userFields, createdAt: new Date(rec.createdAt) },
      update: userFields,
    });
    await tx.userProfile.upsert({
      where: { userId: rec.id },
      create: { userId: rec.id, ...profileFields },
      update: profileFields,
    });
    await tx.userDisplayPreference.upsert({
      where: { userId: rec.id },
      create: { userId: rec.id, ...prefFields },
      update: prefFields,
    });
    await tx.userNotificationPreference.upsert({
      where: { userId: rec.id },
      create: { userId: rec.id, ...npFields },
      update: npFields,
    });

    await tx.userSocialAccount.deleteMany({ where: { userId: rec.id } });
    if (rec.accounts.length) {
      await tx.userSocialAccount.createMany({
        data: rec.accounts.map((a) => ({
          userId: rec.id,
          provider: a.provider,
          providerAccountId: a.providerAccountId,
          email: a.email || null,
          displayName: a.displayName || null,
          photoUrl: a.photoUrl || null,
          createdAt: new Date(a.connectedAt),
          updatedAt: now,
        })),
      });
    }

    await tx.userInterest.deleteMany({ where: { userId: rec.id } });
    if (interestRows.length) await tx.userInterest.createMany({ data: interestRows });

    await tx.userFollow.deleteMany({ where: { userId: rec.id } });
    if (rec.follows.length) {
      await tx.userFollow.createMany({
        data: rec.follows.map((f) => ({ userId: rec.id, kind: f.kind, slug: f.slug, label: f.label, createdAt: new Date(f.createdAt) })),
      });
    }

    await tx.userSavedStory.deleteMany({ where: { userId: rec.id } });
    await tx.userCollection.deleteMany({ where: { userId: rec.id } });
    if (rec.collections.length) {
      await tx.userCollection.createMany({
        data: rec.collections.map((c) => ({
          id: c.id,
          userId: rec.id,
          name: c.name,
          description: c.description || null,
          createdAt: new Date(c.createdAt),
          updatedAt: now,
        })),
      });
    }
    if (rec.savedStories.length) {
      await tx.userSavedStory.createMany({
        data: rec.savedStories.map((s) => ({
          userId: rec.id,
          storySlug: s.slug,
          collectionId: s.collectionId,
          savedAt: new Date(s.savedAt),
        })),
      });
    }

    await tx.magazine.deleteMany({ where: { ownerId: rec.id } });
    if (rec.magazines.length) {
      await tx.magazine.createMany({
        data: rec.magazines.map((m) => ({
          id: m.id,
          ownerId: rec.id,
          title: m.title,
          slug: m.slug,
          description: m.description || null,
          coverUrl: m.coverUrl || null,
          storySlugs: JSON.stringify(m.items),
          visibility: m.visibility,
          createdAt: new Date(m.createdAt),
          updatedAt: new Date(m.updatedAt),
        })),
      });
    }

    await tx.userRegisteredEvent.deleteMany({ where: { userId: rec.id } });
    if (rec.registeredEvents.length) {
      await tx.userRegisteredEvent.createMany({
        data: rec.registeredEvents.map((r) => ({
          userId: rec.id,
          eventSlug: r.slug,
          note: r.note || null,
          registeredAt: new Date(r.registeredAt),
        })),
      });
    }

    await tx.userEventActivity.deleteMany({ where: { userId: rec.id } });
    if (activityRows.length) await tx.userEventActivity.createMany({ data: activityRows });

    await tx.userPreferredLocation.deleteMany({ where: { userId: rec.id } });
    if (rec.preferredLocations.length) {
      await tx.userPreferredLocation.createMany({
        data: rec.preferredLocations.map((l) => ({ userId: rec.id, city: l.city || null, country: l.country || null })),
      });
    }

    await tx.userNotification.deleteMany({ where: { userId: rec.id } });
    if (rec.notifications.length) {
      await tx.userNotification.createMany({
        data: rec.notifications.map((n) => ({
          id: n.id,
          userId: rec.id,
          title: n.title,
          body: n.body,
          href: n.href,
          read: n.read,
          createdAt: new Date(n.createdAt),
        })),
      });
    }

    await tx.userConsent.deleteMany({ where: { userId: rec.id } });
    if (rec.consents.length) {
      await tx.userConsent.createMany({
        data: rec.consents.map((c) => ({
          userId: rec.id,
          kind: c.kind,
          granted: c.granted,
          grantedAt: c.grantedAt ? new Date(c.grantedAt) : null,
          withdrawnAt: c.withdrawnAt ? new Date(c.withdrawnAt) : null,
          updatedAt: new Date(c.updatedAt),
        })),
      });
    }

    await tx.userStoryView.deleteMany({ where: { userId: rec.id } });
    if (rec.readingHistory.length) {
      await tx.userStoryView.createMany({
        data: rec.readingHistory.map((h) => ({ userId: rec.id, storySlug: h.slug, viewedAt: new Date(h.viewedAt) })),
      });
    }

    await tx.newsletterSubscription.deleteMany({ where: { userId: rec.id } });
    await tx.newsletterSubscription.create({
      data: {
        userId: rec.id,
        email: rec.email,
        frequency: nl.frequency,
        categories: JSON.stringify(nl.categories),
        regions: JSON.stringify(nl.regions),
        language: nl.language,
        verified: rec.emailVerified,
        subscribed: nl.subscribed,
        newsletters: JSON.stringify(nl.newsletters),
        emailPreferences: nl.emailPreferences,
        audit: JSON.stringify(nl.audit),
        consentedAt: nl.consentedAt ? new Date(nl.consentedAt) : null,
        updatedAt: now,
      },
    });

    await tx.adminAuditLog.deleteMany({ where: { entityType: 'User', entityId: rec.id } });
    if (rec.auditLog.length) {
      await tx.adminAuditLog.createMany({
        data: rec.auditLog.map((a) => ({
          actorId: rec.id,
          action: a.action,
          entityType: 'User',
          entityId: rec.id,
          metadata: { detail: a.detail },
          createdAt: new Date(a.at),
        })),
      });
    }
  });
}

async function deleteUserRows(tx: Prisma.TransactionClient, userId: string) {
  await tx.userSavedStory.deleteMany({ where: { userId } });
  await tx.userCollection.deleteMany({ where: { userId } });
  await tx.userInterest.deleteMany({ where: { userId } });
  await tx.userFollow.deleteMany({ where: { userId } });
  await tx.magazine.deleteMany({ where: { ownerId: userId } });
  await tx.userRegisteredEvent.deleteMany({ where: { userId } });
  await tx.userEventActivity.deleteMany({ where: { userId } });
  await tx.userPreferredLocation.deleteMany({ where: { userId } });
  await tx.userNotification.deleteMany({ where: { userId } });
  await tx.userConsent.deleteMany({ where: { userId } });
  await tx.userStoryView.deleteMany({ where: { userId } });
  await tx.userSocialAccount.deleteMany({ where: { userId } });
  await tx.newsletterSubscription.deleteMany({ where: { userId } });
  await tx.adminAuditLog.deleteMany({ where: { entityType: 'User', entityId: userId } });
  await tx.userProfile.deleteMany({ where: { userId } });
  await tx.userDisplayPreference.deleteMany({ where: { userId } });
  await tx.userNotificationPreference.deleteMany({ where: { userId } });
}

// ---- Passwords and tokens -------------------------------------------------

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const salt = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(parts[2], 'hex');
    const actual = (await scrypt(password, salt, expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

const attempts = new Map<string, { count: number; resetAt: number }>();
export function checkRateLimit(key: string, limit = 10, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}
export function clearRateLimit(key: string) {
  attempts.delete(key);
}

// ---- Users and identities -------------------------------------------------

export async function getUserById(userId: string): Promise<UserAccountRecord | null> {
  return loadRecord(userId);
}

export async function findUserByEmail(email: string): Promise<UserAccountRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const hit = await db.user.findFirst({
    where: { email: normalized, status: { not: 'deleted' } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
  return hit ? loadRecord(hit.id) : null;
}

export async function ensureOAuthUser(input: {
  provider: string;
  providerAccountId: string;
  email: string | null;
  name: string | null;
  image: string | null;
  emailVerified: boolean;
}): Promise<UserAccountRecord> {
  return serialize(async () => {
    const linked = await db.userSocialAccount.findFirst({
      where: { provider: input.provider, providerAccountId: input.providerAccountId },
      select: { userId: true },
    });
    if (linked) {
      const rec = await loadRecord(linked.userId);
      if (rec) {
        if (rec.status !== 'active') throw new AccountError('account_suspended', 'This account is suspended.', 403);
        const acct = rec.accounts.find((a) => a.provider === input.provider && a.providerAccountId === input.providerAccountId);
        if (acct) {
          acct.email = input.email || acct.email;
          acct.displayName = input.name || acct.displayName;
          acct.photoUrl = input.image || acct.photoUrl;
        }
        if (input.email && !rec.email) rec.email = input.email;
        await saveRecord(rec);
        return rec;
      }
    }
    if (!input.email) throw new AccountError('email_required', 'The sign-in provider did not share an email address.', 400);
    const email = input.email.trim().toLowerCase();
    // Account linking rule: link automatically only when the email is verified by
    // the provider (Google verified_email) and a local account owns that email.
    const existing = input.emailVerified
      ? await db.user.findFirst({ where: { email, status: { not: 'deleted' } }, select: { id: true }, orderBy: { createdAt: 'asc' } })
      : null;
    if (existing) {
      const rec = await loadRecord(existing.id);
      if (!rec) throw new AccountError('account_error', 'Account could not be loaded.', 500);
      if (rec.status !== 'active') throw new AccountError('account_suspended', 'This account is suspended.', 403);
      if (!rec.accounts.some((a) => a.provider === input.provider && a.providerAccountId === input.providerAccountId)) {
        rec.accounts.push({
          provider: input.provider,
          providerAccountId: input.providerAccountId,
          email,
          displayName: input.name || undefined,
          photoUrl: input.image || undefined,
          connectedAt: nowIso(),
        });
      }
      rec.emailVerified = true;
      rec.auditLog.push({ at: nowIso(), action: 'account.linked', detail: `${input.provider} linked` });
      await saveRecord(rec);
      return rec;
    }
    const rec = emptyRecord({
      email,
      name: input.name,
      image: input.image,
      emailVerified: input.emailVerified,
      provider: input.provider,
      providerAccountId: input.providerAccountId,
    });
    rec.auditLog.push({ at: nowIso(), action: 'account.created', detail: `Created via ${input.provider}` });
    await saveRecord(rec);
    return rec;
  });
}

export async function registerUser(input: { email: string; password: string; name?: string }): Promise<UserAccountRecord> {
  const email = (input.email || '').trim().toLowerCase();
  const name = (input.name || '').trim().slice(0, 80) || null;
  const password = input.password || '';
  if (!EMAIL_RE.test(email) || email.length > 254) throw new AccountError('invalid_email', 'Enter a valid email address.');
  if (password.length < 8 || password.length > 128) throw new AccountError('weak_password', 'Use a password of 8 to 128 characters.');
  if (!checkRateLimit(`register:${email}`, 5)) throw new AccountError('rate_limited', 'Too many attempts. Try again later.', 429);
  return serialize(async () => {
    const existing = await db.user.findFirst({ where: { email, status: { not: 'deleted' } }, select: { id: true } });
    if (existing) {
      throw new AccountError('email_in_use', 'An account already exists for this email. Sign in instead.', 409);
    }
    const rec = emptyRecord({ email, name, emailVerified: false });
    rec.passwordHash = await hashPassword(password);
    rec.auditLog.push({ at: nowIso(), action: 'account.created', detail: 'Created with email and password' });
    // Welcome in-app notice is a transactional account message, not marketing.
    rec.notifications.unshift({
      id: newId(),
      title: 'Welcome to Expressions of India',
      body: 'Complete your profile and choose your cultural interests to start personalizing your library.',
      href: '/account/profile',
      createdAt: nowIso(),
      read: false,
    });
    await saveRecord(rec);
    return rec;
  });
}

export async function authenticateWithPassword(emailInput: string, password: string) {
  const email = (emailInput || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || !password) return null;
  if (!checkRateLimit(`login:${email}`, 10)) throw new AccountError('rate_limited', 'Too many sign-in attempts. Try again later.', 429);
  const rec = await findUserByEmail(email);
  if (!rec || rec.status !== 'active') return null;
  const ok = await verifyPassword(password, rec.passwordHash);
  if (!ok) return null;
  clearRateLimit(`login:${email}`);
  return rec;
}

export async function mutateUser<T>(
  userId: string,
  fn: (rec: UserAccountRecord) => T | Promise<T>,
): Promise<T> {
  return serialize(async () => {
    const rec = await loadRecord(userId);
    if (!rec) throw new AccountError('not_found', 'Account not found.', 404);
    if (rec.status !== 'active') throw new AccountError('account_suspended', 'This account is suspended.', 403);
    const result = await fn(rec);
    await saveRecord(rec);
    return result;
  });
}

// ---- Validation helpers ---------------------------------------------------

function str(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function strArray(value: unknown, allowed: readonly string[] | null, max = 60): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const raw of value) {
    const v = str(raw, 100);
    if (!v) continue;
    if (allowed && !allowed.includes(v)) continue;
    seen.add(v);
    if (seen.size >= max) break;
  }
  return [...seen];
}
function assertHttpUrl(value: string, label: string) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('bad');
    return url.toString().slice(0, 500);
  } catch {
    throw new AccountError('invalid_url', `${label} must be an http or https link.`);
  }
}

// ---- Profile --------------------------------------------------------------

export interface ProfileInput {
  firstName?: unknown;
  lastName?: unknown;
  displayName?: unknown;
  bio?: unknown;
  dateOfBirth?: unknown;
  gender?: unknown;
  email?: unknown;
  phone?: unknown;
  country?: unknown;
  state?: unknown;
  city?: unknown;
  timeZone?: unknown;
  preferredLanguages?: unknown;
  regions?: unknown;
  interests?: unknown;
  photoUrl?: unknown;
}

export async function updateProfile(userId: string, input: ProfileInput) {
  return mutateUser(userId, (rec) => {
    const p = rec.profile;
    if (input.firstName !== undefined) p.firstName = str(input.firstName, 60);
    if (input.lastName !== undefined) p.lastName = str(input.lastName, 60);
    if (input.displayName !== undefined) p.displayName = str(input.displayName, 80);
    if (input.bio !== undefined) p.bio = str(input.bio, 600);
    if (input.dateOfBirth !== undefined) {
      const dob = str(input.dateOfBirth, 10);
      if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new AccountError('invalid_dob', 'Date of birth must use YYYY-MM-DD.');
      if (dob && new Date(dob).getTime() > Date.now()) throw new AccountError('invalid_dob', 'Date of birth cannot be in the future.');
      p.dateOfBirth = dob;
    }
    if (input.gender !== undefined) p.gender = str(input.gender, 40);
    if (input.email !== undefined) {
      const email = str(input.email, 254).toLowerCase();
      if (email && email !== rec.email) {
        if (!EMAIL_RE.test(email)) throw new AccountError('invalid_email', 'Enter a valid email address.');
        p.email = email;
      }
    }
    if (input.phone !== undefined) {
      const phone = str(input.phone, 30);
      if (phone && !/^[+()\-\s\d]{6,30}$/.test(phone)) throw new AccountError('invalid_phone', 'Enter a valid phone number.');
      p.phone = phone;
    }
    if (input.country !== undefined) p.country = str(input.country, 80);
    if (input.state !== undefined) p.state = str(input.state, 80);
    if (input.city !== undefined) p.city = str(input.city, 80);
    if (input.timeZone !== undefined) {
      const tz = str(input.timeZone, 60);
      if (tz && !TIME_ZONES.includes(tz)) throw new AccountError('invalid_timezone', 'Choose a supported time zone.');
      p.timeZone = tz;
    }
    if (input.preferredLanguages !== undefined) p.preferredLanguages = strArray(input.preferredLanguages, PREFERRED_LANGUAGES, 15);
    if (input.regions !== undefined) p.regions = strArray(input.regions, INDIAN_STATES_AND_REGIONS, 40);
    if (input.photoUrl !== undefined) p.photoUrl = assertHttpUrl(str(input.photoUrl, 500), 'Avatar URL');
    if (input.interests !== undefined && typeof input.interests === 'object' && input.interests !== null) {
      const src = input.interests as Record<string, unknown>;
      for (const group of INTEREST_GROUPS) {
        if (group.key in src) p.interests[group.key] = strArray(src[group.key], group.options, 30);
      }
    }
    if (!p.displayName) p.displayName = [p.firstName, p.lastName].filter(Boolean).join(' ') || rec.name || '';
    rec.name = p.displayName || rec.name;
    rec.auditLog.push({ at: nowIso(), action: 'profile.updated', detail: 'Profile saved' });
    return p;
  });
}

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX_BYTES = 512 * 1024;

export function validateAvatar(buffer: Buffer, mime: string): string {
  if (!AVATAR_TYPES.includes(mime)) throw new AccountError('invalid_avatar_type', 'Use a JPEG, PNG or WebP image.');
  if (!buffer || buffer.length === 0) throw new AccountError('invalid_avatar', 'The image file is empty.');
  if (buffer.length > AVATAR_MAX_BYTES) throw new AccountError('avatar_too_large', 'The image must be 512 KB or smaller.');
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const png = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const webp = buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if ((mime === 'image/jpeg' && !jpeg) || (mime === 'image/png' && !png) || (mime === 'image/webp' && !webp)) {
    throw new AccountError('invalid_avatar', 'The file content does not match the image type.');
  }
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

export async function updateAvatar(userId: string, dataUrl: string) {
  return mutateUser(userId, (rec) => {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
      throw new AccountError('invalid_avatar', 'Invalid image data.');
    }
    rec.profile.photoUrl = dataUrl;
    rec.auditLog.push({ at: nowIso(), action: 'profile.avatar', detail: 'Avatar updated' });
    return rec.profile.photoUrl;
  });
}

export async function removeAvatar(userId: string) {
  return mutateUser(userId, (rec) => {
    rec.profile.photoUrl = '';
    return true;
  });
}

export function profileCompletion(rec: UserAccountRecord): number {
  const p = rec.profile;
  const checks = [
    Boolean(p.firstName),
    Boolean(p.lastName),
    Boolean(p.displayName),
    Boolean(p.bio),
    Boolean(p.photoUrl || rec.image),
    Boolean(p.country),
    Boolean(p.city),
    Boolean(p.preferredLanguages.length),
    Boolean(p.regions.length),
    Object.values(p.interests).some((v) => v.length > 0),
    Boolean(p.timeZone),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

// ---- Follows / interests --------------------------------------------------

const FOLLOW_LABELS: Record<FollowKind, (slug: string) => string> = {
  topic: (s) => s.replace(/-/g, ' '),
  category: (s) => ALL_CATEGORY_OPTIONS.find((c) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-') === s) || s.replace(/-/g, ' '),
  region: (s) => s.replace(/-/g, ' '),
  artist: (s) => s.replace(/-/g, ' '),
  institution: (s) => s.replace(/-/g, ' '),
  organizer: (s) => s.replace(/-/g, ' '),
  venue: (s) => s.replace(/-/g, ' '),
};

export async function toggleFollow(userId: string, kindInput: unknown, slugInput: unknown, labelInput?: unknown) {
  const kind = str(kindInput, 20) as FollowKind;
  if (!FOLLOW_KINDS.includes(kind)) throw new AccountError('invalid_follow_kind', 'Unsupported follow type.');
  const slug = str(slugInput, 100).toLowerCase();
  if (!slug) throw new AccountError('invalid_slug', 'A topic is required.');
  return mutateUser(userId, (rec) => {
    const at = rec.follows.findIndex((f) => f.kind === kind && f.slug === slug);
    if (at >= 0) {
      rec.follows.splice(at, 1);
      return { following: false, kind, slug };
    }
    if (rec.follows.length >= 200) throw new AccountError('limit_reached', 'You reached the follow limit.');
    rec.follows.push({
      kind,
      slug,
      label: str(labelInput, 120) || FOLLOW_LABELS[kind](slug),
      createdAt: nowIso(),
    });
    return { following: true, kind, slug };
  });
}

// ---- Saved stories and collections ---------------------------------------

function requireStory(slugInput: unknown): string {
  const slug = str(slugInput, 120);
  if (!slug || !libraryBySlug[slug]) throw new AccountError('invalid_story', 'Story not found.');
  return slug;
}

export async function saveStory(userId: string, slugInput: unknown, collectionIdInput?: unknown) {
  const slug = requireStory(slugInput);
  return mutateUser(userId, (rec) => {
    const existing = rec.savedStories.find((s) => s.slug === slug);
    if (existing) return existing;
    if (rec.savedStories.length >= 2000) throw new AccountError('limit_reached', 'Saved story limit reached.');
    const item: SavedStory = { slug, collectionId: null, savedAt: nowIso() };
    let collectionId = str(collectionIdInput, 40) || null;
    if (collectionId && !rec.collections.some((c) => c.id === collectionId)) collectionId = null;
    item.collectionId = collectionId;
    rec.savedStories.unshift(item);
    return item;
  });
}

export async function removeSavedStory(userId: string, slugInput: unknown) {
  const slug = str(slugInput, 120);
  return mutateUser(userId, (rec) => {
    const before = rec.savedStories.length;
    rec.savedStories = rec.savedStories.filter((s) => s.slug !== slug);
    return { removed: rec.savedStories.length !== before };
  });
}

export async function assignStoryCollection(userId: string, slugInput: unknown, collectionIdInput: unknown) {
  const slug = str(slugInput, 120);
  return mutateUser(userId, (rec) => {
    const item = rec.savedStories.find((s) => s.slug === slug);
    if (!item) throw new AccountError('not_saved', 'Save the story first.', 404);
    const collectionId = str(collectionIdInput, 40) || null;
    if (collectionId && !rec.collections.some((c) => c.id === collectionId)) {
      throw new AccountError('invalid_collection', 'Collection not found.');
    }
    item.collectionId = collectionId;
    return item;
  });
}

export async function createCollection(userId: string, input: { name?: unknown; description?: unknown }) {
  const name = str(input.name, 80);
  if (!name) throw new AccountError('invalid_name', 'Give the collection a name.');
  return mutateUser(userId, (rec) => {
    if (rec.collections.length >= 50) throw new AccountError('limit_reached', 'Collection limit reached.');
    if (rec.collections.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new AccountError('duplicate_collection', 'A collection with this name exists.');
    }
    const col: Collection = { id: newId(), name, description: str(input.description, 200), createdAt: nowIso() };
    rec.collections.push(col);
    return col;
  });
}

export async function updateCollection(userId: string, id: string, input: { name?: unknown; description?: unknown }) {
  return mutateUser(userId, (rec) => {
    const col = rec.collections.find((c) => c.id === id);
    if (!col) throw new AccountError('not_found', 'Collection not found.', 404);
    if (input.name !== undefined) {
      const name = str(input.name, 80);
      if (!name) throw new AccountError('invalid_name', 'Give the collection a name.');
      if (rec.collections.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
        throw new AccountError('duplicate_collection', 'A collection with this name exists.');
      }
      col.name = name;
    }
    if (input.description !== undefined) col.description = str(input.description, 200);
    return col;
  });
}

export async function deleteCollection(userId: string, id: string) {
  return mutateUser(userId, (rec) => {
    const at = rec.collections.findIndex((c) => c.id === id);
    if (at < 0) throw new AccountError('not_found', 'Collection not found.', 404);
    rec.collections.splice(at, 1);
    for (const s of rec.savedStories) if (s.collectionId === id) s.collectionId = null;
    return { deleted: true };
  });
}

// ---- Magazines ------------------------------------------------------------

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48) || 'magazine';
}

const VISIBILITIES = ['PRIVATE', 'UNLISTED', 'PUBLIC'] as const;

export async function createMagazine(userId: string, input: Record<string, unknown>) {
  const title = str(input.title, 100);
  if (!title) throw new AccountError('invalid_title', 'Give the magazine a title.');
  return mutateUser(userId, (rec) => {
    if (rec.magazines.length >= 50) throw new AccountError('limit_reached', 'Magazine limit reached.');
    const visibility = VISIBILITIES.includes(input.visibility as (typeof VISIBILITIES)[number])
      ? (input.visibility as MagazineRecord['visibility'])
      : rec.preferences.publicMagazinesDefault
        ? 'PUBLIC'
        : 'PRIVATE';
    const ts = nowIso();
    const mag: MagazineRecord = {
      id: newId(),
      slug: `${slugify(title)}-${randomBytes(3).toString('hex')}`,
      title,
      description: str(input.description, 400),
      coverUrl: assertHttpUrl(str(input.coverUrl, 500), 'Cover image'),
      visibility,
      items: [],
      createdAt: ts,
      updatedAt: ts,
    };
    if (input.articleSlug) {
      const slug = requireStory(input.articleSlug);
      mag.items.push(slug);
    }
    rec.magazines.push(mag);
    return mag;
  });
}

export async function updateMagazine(userId: string, id: string, input: Record<string, unknown>) {
  return mutateUser(userId, (rec) => {
    const mag = rec.magazines.find((m) => m.id === id);
    if (!mag) throw new AccountError('not_found', 'Magazine not found.', 404);
    if (input.title !== undefined) {
      const title = str(input.title, 100);
      if (!title) throw new AccountError('invalid_title', 'Give the magazine a title.');
      mag.title = title;
    }
    if (input.description !== undefined) mag.description = str(input.description, 400);
    if (input.coverUrl !== undefined) mag.coverUrl = assertHttpUrl(str(input.coverUrl, 500), 'Cover image');
    if (input.visibility !== undefined) {
      if (!VISIBILITIES.includes(input.visibility as (typeof VISIBILITIES)[number])) {
        throw new AccountError('invalid_visibility', 'Choose private, unlisted or public.');
      }
      mag.visibility = input.visibility as MagazineRecord['visibility'];
    }
    mag.updatedAt = nowIso();
    return mag;
  });
}

export async function deleteMagazine(userId: string, id: string) {
  return mutateUser(userId, (rec) => {
    const at = rec.magazines.findIndex((m) => m.id === id);
    if (at < 0) throw new AccountError('not_found', 'Magazine not found.', 404);
    rec.magazines.splice(at, 1);
    return { deleted: true };
  });
}

export async function addMagazineItem(userId: string, id: string, slugInput: unknown) {
  const slug = requireStory(slugInput);
  return mutateUser(userId, (rec) => {
    const mag = rec.magazines.find((m) => m.id === id);
    if (!mag) throw new AccountError('not_found', 'Magazine not found.', 404);
    if (mag.items.includes(slug)) throw new AccountError('duplicate_item', 'This story is already in the magazine.', 409);
    if (mag.items.length >= 100) throw new AccountError('limit_reached', 'Magazine item limit reached.');
    mag.items.push(slug);
    mag.updatedAt = nowIso();
    return mag;
  });
}

export async function removeMagazineItem(userId: string, id: string, slugInput: unknown) {
  const slug = str(slugInput, 120);
  return mutateUser(userId, (rec) => {
    const mag = rec.magazines.find((m) => m.id === id);
    if (!mag) throw new AccountError('not_found', 'Magazine not found.', 404);
    mag.items = mag.items.filter((s) => s !== slug);
    mag.updatedAt = nowIso();
    return mag;
  });
}

export async function reorderMagazineItem(userId: string, id: string, slugInput: unknown, directionInput: unknown) {
  const slug = str(slugInput, 120);
  const dir = directionInput === 'down' ? 1 : -1;
  return mutateUser(userId, (rec) => {
    const mag = rec.magazines.find((m) => m.id === id);
    if (!mag) throw new AccountError('not_found', 'Magazine not found.', 404);
    const at = mag.items.indexOf(slug);
    const to = at + dir;
    if (at < 0 || to < 0 || to >= mag.items.length) return mag;
    [mag.items[at], mag.items[to]] = [mag.items[to], mag.items[at]];
    mag.updatedAt = nowIso();
    return mag;
  });
}

export async function getPublicMagazine(slug: string) {
  if (!slug) return null;
  const mag = await db.magazine.findFirst({
    where: { slug, visibility: { not: 'PRIVATE' }, owner: { status: { not: 'deleted' } } },
    include: { owner: { include: { profile: true } } },
  });
  if (!mag) return null;
  const ownerName = mag.owner.profile?.displayName || mag.owner.name || 'An Expressions of India reader';
  return {
    magazine: {
      id: mag.id,
      slug: mag.slug,
      title: mag.title,
      description: mag.description ?? '',
      coverUrl: mag.coverUrl ?? '',
      visibility: mag.visibility as MagazineRecord['visibility'],
      items: parseList<string>(mag.storySlugs),
      createdAt: mag.createdAt.toISOString(),
      updatedAt: mag.updatedAt.toISOString(),
    },
    ownerName,
  };
}

// ---- Events ---------------------------------------------------------------

function requireEvent(slugInput: unknown): string {
  const slug = str(slugInput, 140);
  if (!slug || !worldEventBySlug(slug)) throw new AccountError('invalid_event', 'Event not found.');
  return slug;
}

export async function toggleSavedEvent(userId: string, slugInput: unknown) {
  const slug = requireEvent(slugInput);
  return mutateUser(userId, (rec) => {
    const at = rec.savedEvents.indexOf(slug);
    if (at >= 0) {
      rec.savedEvents.splice(at, 1);
      return { saved: false };
    }
    if (rec.savedEvents.length >= 500) throw new AccountError('limit_reached', 'Saved event limit reached.');
    rec.savedEvents.push(slug);
    return { saved: true };
  });
}

export async function toggleInterestedEvent(userId: string, slugInput: unknown) {
  const slug = requireEvent(slugInput);
  return mutateUser(userId, (rec) => {
    const at = rec.interestedEvents.indexOf(slug);
    if (at >= 0) {
      rec.interestedEvents.splice(at, 1);
      return { interested: false };
    }
    rec.interestedEvents.push(slug);
    return { interested: true };
  });
}

export async function recordEventRegistration(userId: string, slugInput: unknown, noteInput?: unknown) {
  const slug = requireEvent(slugInput);
  const note = str(noteInput, 200);
  return mutateUser(userId, (rec) => {
    const existing = rec.registeredEvents.find((r) => r.slug === slug);
    if (existing) {
      existing.note = note;
      return existing;
    }
    const item: RegisteredEvent = { slug, note, registeredAt: nowIso() };
    rec.registeredEvents.push(item);
    return item;
  });
}

export async function removeEventLink(userId: string, slugInput: unknown) {
  const slug = str(slugInput, 140);
  return mutateUser(userId, (rec) => {
    rec.savedEvents = rec.savedEvents.filter((s) => s !== slug);
    rec.interestedEvents = rec.interestedEvents.filter((s) => s !== slug);
    rec.registeredEvents = rec.registeredEvents.filter((r) => r.slug !== slug);
    return { removed: true };
  });
}

export async function toggleFollowedOrganizer(userId: string, nameInput: unknown) {
  const name = str(nameInput, 120);
  if (!name) throw new AccountError('invalid_name', 'Organizer name is required.');
  return mutateUser(userId, (rec) => {
    const at = rec.followedOrganizers.indexOf(name);
    if (at >= 0) {
      rec.followedOrganizers.splice(at, 1);
      return { following: false };
    }
    rec.followedOrganizers.push(name);
    return { following: true };
  });
}

export async function toggleFollowedVenue(userId: string, nameInput: unknown) {
  const name = str(nameInput, 160);
  if (!name) throw new AccountError('invalid_name', 'Venue name is required.');
  return mutateUser(userId, (rec) => {
    const at = rec.followedVenues.indexOf(name);
    if (at >= 0) {
      rec.followedVenues.splice(at, 1);
      return { following: false };
    }
    rec.followedVenues.push(name);
    return { following: true };
  });
}

export async function updatePreferredLocations(userId: string, locationsInput: unknown) {
  if (!Array.isArray(locationsInput)) throw new AccountError('invalid_locations', 'Locations must be a list.');
  const locations: PreferredLocation[] = [];
  for (const raw of locationsInput.slice(0, 20)) {
    const item = raw as Record<string, unknown>;
    const city = str(item?.city, 80);
    const country = str(item?.country, 80);
    if (!city && !country) continue;
    if (country && !COUNTRIES.includes(country)) throw new AccountError('invalid_country', 'Choose a supported country.');
    if (!locations.some((l) => l.city === city && l.country === country)) locations.push({ city, country });
  }
  return mutateUser(userId, (rec) => {
    rec.preferredLocations = locations;
    return locations;
  });
}

// ---- Newsletter -----------------------------------------------------------

export async function updateNewsletter(userId: string, input: Record<string, unknown>) {
  const validNewsletters = NEWSLETTERS.map((n) => n.id) as string[];
  return mutateUser(userId, (rec) => {
    const nl = rec.newsletter;
    const before = nl.subscribed;
    if (input.subscribed !== undefined) nl.subscribed = Boolean(input.subscribed);
    if (input.newsletters !== undefined) nl.newsletters = strArray(input.newsletters, validNewsletters, 10);
    if (input.categories !== undefined) nl.categories = strArray(input.categories, ALL_CATEGORY_OPTIONS, 30);
    if (input.regions !== undefined) nl.regions = strArray(input.regions, null, 40);
    if (input.language !== undefined) nl.language = str(language(input.language), 20) || 'en';
    if (input.frequency !== undefined) {
      const freq = str(input.frequency, 20) as NewsletterData['frequency'];
      if (!NEWSLETTER_FREQUENCIES.includes(freq)) throw new AccountError('invalid_frequency', 'Choose daily, weekly or monthly.');
      nl.frequency = freq;
    }
    if (input.emailPreferences !== undefined) nl.emailPreferences = Boolean(input.emailPreferences);
    if (nl.subscribed && !before) {
      nl.consentedAt = nowIso();
      setConsent(rec, 'newsletter', true);
      nl.audit.push({ at: nowIso(), action: 'subscribed', detail: `${nl.newsletters.length || 1} newsletter(s), ${nl.frequency}` });
    } else if (!nl.subscribed && before) {
      setConsent(rec, 'newsletter', false);
      nl.audit.push({ at: nowIso(), action: 'unsubscribed', detail: 'Unsubscribed by user' });
    } else if (nl.subscribed) {
      nl.audit.push({ at: nowIso(), action: 'preferences_updated', detail: 'Preferences updated' });
    }
    if (nl.audit.length > 50) nl.audit = nl.audit.slice(-50);
    return nl;
  });
}

function language(code: unknown): string {
  const v = str(code, 10);
  return /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(v) ? v : 'en';
}

// ---- Notifications --------------------------------------------------------

function setConsent(rec: UserAccountRecord, kind: string, granted: boolean) {
  const existing = rec.consents.find((c) => c.kind === kind);
  const ts = nowIso();
  if (existing) {
    if (existing.granted !== granted) {
      if (granted) existing.grantedAt = ts;
      else existing.withdrawnAt = ts;
    }
    existing.granted = granted;
    existing.updatedAt = ts;
  } else {
    rec.consents.push({ kind, granted, grantedAt: granted ? ts : null, withdrawnAt: granted ? null : ts, updatedAt: ts });
  }
}

export async function updateNotificationPrefs(userId: string, input: Record<string, unknown>) {
  return mutateUser(userId, (rec) => {
    const prefs = rec.notificationPrefs;
    for (const type of NOTIFICATION_TYPES) {
      if (type.key in input) prefs[type.key] = Boolean(input[type.key]);
    }
    const anyOn = Object.values(prefs).some(Boolean);
    setConsent(rec, 'notifications', anyOn);
    return prefs;
  });
}

function notify(
  rec: UserAccountRecord,
  input: { title: string; body: string; href: string; type: NotificationTypeKey },
) {
  if (!rec.notificationPrefs[input.type]) return;
  rec.notifications.unshift({
    id: newId(),
    title: input.title,
    body: input.body,
    href: input.href,
    createdAt: nowIso(),
    read: false,
  });
  if (rec.notifications.length > 100) rec.notifications.length = 100;
}

export async function markNotificationRead(userId: string, id: string) {
  return mutateUser(userId, (rec) => {
    const item = rec.notifications.find((n) => n.id === id);
    if (!item) throw new AccountError('not_found', 'Notification not found.', 404);
    item.read = true;
    return item;
  });
}

export async function markAllNotificationsRead(userId: string) {
  return mutateUser(userId, (rec) => {
    for (const n of rec.notifications) n.read = true;
    return { ok: true };
  });
}

// ---- Reading history ------------------------------------------------------

export async function recordStoryView(userId: string, slug: string) {
  if (!libraryBySlug[slug]) return;
  try {
    await mutateUser(userId, (rec) => {
      if (!rec.preferences.readingHistoryEnabled) return;
      rec.readingHistory = rec.readingHistory.filter((h) => h.slug !== slug);
      rec.readingHistory.unshift({ slug, viewedAt: nowIso() });
      if (rec.readingHistory.length > 200) rec.readingHistory.length = 200;
    });
  } catch {
    // Reading history is optional. Never block a page view.
  }
}

export async function clearReadingHistory(userId: string) {
  return mutateUser(userId, (rec) => {
    rec.readingHistory = [];
    return { ok: true };
  });
}

// ---- Settings, security and privacy --------------------------------------

export async function updateSettings(userId: string, input: Record<string, unknown>) {
  return mutateUser(userId, (rec) => {
    const p = rec.preferences;
    if (input.language !== undefined) p.language = language(input.language);
    if (input.dateFormat !== undefined) {
      if (!['DMY', 'MDY', 'YMD'].includes(input.dateFormat as string)) throw new AccountError('invalid_format', 'Choose a date format.');
      p.dateFormat = input.dateFormat as PreferenceData['dateFormat'];
    }
    if (input.timeFormat !== undefined) {
      if (!['12h', '24h'].includes(input.timeFormat as string)) throw new AccountError('invalid_format', 'Choose a time format.');
      p.timeFormat = input.timeFormat as PreferenceData['timeFormat'];
    }
    if (input.theme !== undefined) {
      if (!['light', 'dark', 'system'].includes(input.theme as string)) throw new AccountError('invalid_theme', 'Choose light, dark or system.');
      p.theme = input.theme as PreferenceData['theme'];
    }
    if (input.contentDisplay !== undefined) {
      if (!['comfortable', 'compact'].includes(input.contentDisplay as string)) throw new AccountError('invalid_display', 'Choose a display density.');
      p.contentDisplay = input.contentDisplay as PreferenceData['contentDisplay'];
    }
    if (input.personalizationEnabled !== undefined) {
      p.personalizationEnabled = Boolean(input.personalizationEnabled);
      setConsent(rec, 'personalization', p.personalizationEnabled);
    }
    if (input.readingHistoryEnabled !== undefined) p.readingHistoryEnabled = Boolean(input.readingHistoryEnabled);
    if (input.profileVisibility !== undefined) {
      if (!['private', 'public'].includes(input.profileVisibility as string)) throw new AccountError('invalid_visibility', 'Choose a profile visibility.');
      p.profileVisibility = input.profileVisibility as PreferenceData['profileVisibility'];
    }
    if (input.publicMagazinesDefault !== undefined) p.publicMagazinesDefault = Boolean(input.publicMagazinesDefault);
    if (input['consent:analytics'] !== undefined) setConsent(rec, 'analytics', Boolean(input['consent:analytics']));
    rec.auditLog.push({ at: nowIso(), action: 'settings.updated', detail: 'Account settings saved' });
    return p;
  });
}

export async function resetPersonalization(userId: string) {
  return mutateUser(userId, (rec) => {
    rec.preferences.personalizationEnabled = true;
    rec.preferences.readingHistoryEnabled = true;
    rec.savedStories = [];
    rec.follows = rec.follows.filter((f) => ['category', 'region'].includes(f.kind));
    setConsent(rec, 'personalization', true);
    rec.auditLog.push({ at: nowIso(), action: 'personalization.reset', detail: 'Personalization signals reset' });
    return { ok: true };
  });
}

export async function changePassword(
  userId: string,
  input: { currentPassword?: unknown; newPassword?: unknown },
) {
  const current = typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const next = typeof input.newPassword === 'string' ? input.newPassword : '';
  if (next.length < 8 || next.length > 128) throw new AccountError('weak_password', 'Use a password of 8 to 128 characters.');
  return mutateUser(userId, async (rec) => {
    if (rec.passwordHash) {
      if (!(await verifyPassword(current, rec.passwordHash))) {
        throw new AccountError('reauth_required', 'Current password is not correct.', 403);
      }
    }
    rec.passwordHash = await hashPassword(next);
    rec.tokenVersion += 1;
    rec.auditLog.push({ at: nowIso(), action: 'security.password_changed', detail: 'Password changed' });
    return { ok: true };
  });
}

export async function signOutOtherSessions(userId: string) {
  return mutateUser(userId, (rec) => {
    rec.tokenVersion += 1;
    rec.auditLog.push({ at: nowIso(), action: 'security.sessions_revoked', detail: 'Signed out of other sessions' });
    return { tokenVersion: rec.tokenVersion };
  });
}

export async function disconnectProvider(userId: string, providerInput: string) {
  const provider = str(providerInput, 20);
  return mutateUser(userId, (rec) => {
    const acct = rec.accounts.find((a) => a.provider === provider);
    if (!acct) throw new AccountError('not_connected', 'This provider is not connected.', 404);
    const otherWays = rec.accounts.length - 1 + (rec.passwordHash ? 1 : 0);
    if (otherWays < 1) throw new AccountError('last_method', 'Add a password or another login method before disconnecting.', 400);
    rec.accounts = rec.accounts.filter((a) => a.provider !== provider);
    rec.auditLog.push({ at: nowIso(), action: 'security.disconnected', detail: `${provider} disconnected` });
    return { ok: true };
  });
}

export async function exportUserData(userId: string) {
  const rec = await mutateUser(userId, (r) => {
    r.auditLog.push({ at: nowIso(), action: 'privacy.exported', detail: 'Data export generated' });
    return r;
  });
  if (!rec) throw new AccountError('not_found', 'Account not found.', 404);
  const { passwordHash: _passwordHash, ...safe } = rec;
  return { exportedAt: nowIso(), format: 'expressions-of-india-account-v1', account: safe };
}

export async function deleteAccount(userId: string, confirmationInput: unknown) {
  const confirmation = str(confirmationInput, 120).toLowerCase();
  return serialize(async () => {
    const rec = await loadRecord(userId);
    if (!rec) throw new AccountError('not_found', 'Account not found.', 404);
    if (confirmation !== rec.email.toLowerCase() && confirmation !== 'delete') {
      throw new AccountError('confirm_required', 'Type your email address to confirm account deletion.');
    }
    const now = new Date();
    await db.$transaction(async (tx) => {
      await deleteUserRows(tx, rec.id);
      await tx.user.update({
        where: { id: rec.id },
        data: {
          email: `deleted-${rec.id}@deleted.invalid`,
          name: 'Deleted account',
          image: null,
          role: 'READER',
          status: 'deleted',
          deletedAt: now,
          emailVerified: false,
          passwordHash: null,
          updatedAt: now,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: rec.id,
          action: 'account.deleted',
          entityType: 'User',
          entityId: rec.id,
          metadata: { detail: 'Account deleted' },
          createdAt: now,
        },
      });
    });
    return { deleted: true };
  });
}

// Imports one record from the old JSON file store. Used by scripts/import-accounts.ts.
export async function importAccountRecord(record: UserAccountRecord) {
  return serialize(async () => {
    const existing = await db.user.findUnique({ where: { id: record.id }, select: { id: true } });
    await saveRecord(record);
    return { id: record.id, created: !existing };
  });
}

// ---- Admin ----------------------------------------------------------------

export async function isAdmin(userId: string): Promise<boolean> {
  const rec = await getUserById(userId);
  return rec?.role === 'ADMIN' && rec.status === 'active';
}

export async function adminListUsers(query = '') {
  const users = await db.user.findMany({
    include: {
      socialAccounts: { select: { provider: true, providerAccountId: true } },
      profile: { select: { displayName: true, photoUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const q = query.trim().toLowerCase();
  const rows: AccountIndexEntry[] = [];
  for (const u of users) {
    const status: AccountIndexEntry['status'] =
      u.status === 'deleted' ? 'deleted' : u.status === 'suspended' ? 'suspended' : 'active';
    const entry: AccountIndexEntry = {
      id: u.id,
      email: u.email,
      name: u.profile?.displayName || u.name || null,
      image: u.profile?.photoUrl || u.image || null,
      role: u.role,
      status,
      createdAt: u.createdAt.toISOString(),
      ...(u.deletedAt ? { deletedAt: u.deletedAt.toISOString() } : {}),
      accounts: u.socialAccounts.map((a) => ({ provider: a.provider, providerAccountId: a.providerAccountId })),
    };
    if (q && !`${entry.email} ${entry.name || ''} ${entry.id}`.toLowerCase().includes(q)) continue;
    rows.push(entry);
  }
  return rows.slice(0, 100);
}

export async function adminSetUserStatus(userId: string, statusInput: unknown) {
  const status = statusInput === 'suspended' ? 'suspended' : 'active';
  return serialize(async () => {
    const rec = await loadRecord(userId);
    if (!rec) throw new AccountError('not_found', 'Account not found.', 404);
    rec.status = status;
    rec.tokenVersion += 1;
    rec.auditLog.push({ at: nowIso(), action: 'admin.status', detail: `Status set to ${status}` });
    await saveRecord(rec);
    return { id: rec.id, status };
  });
}

export async function adminNewsletterOverview() {
  const [total, subs] = await Promise.all([
    db.user.count({ where: { status: { not: 'deleted' } } }),
    db.newsletterSubscription.findMany({
      where: { subscribed: true, user: { status: { not: 'deleted' } } },
      select: { newsletters: true },
    }),
  ]);
  const counts: Record<string, number> = {};
  for (const sub of subs) {
    for (const id of parseList<string>(sub.newsletters)) counts[id] = (counts[id] || 0) + 1;
  }
  return { totalUsers: total, subscribed: subs.length, counts };
}

export async function adminListPublicMagazines() {
  const mags = await db.magazine.findMany({
    where: { visibility: { not: 'PRIVATE' }, owner: { status: { not: 'deleted' } } },
    include: { owner: { select: { id: true, email: true } } },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });
  return mags.map((m) => ({
    ownerId: m.owner.id,
    ownerEmail: m.owner.email,
    id: m.id,
    slug: m.slug,
    title: m.title,
    visibility: m.visibility as string,
    items: parseList<string>(m.storySlugs).length,
    updatedAt: m.updatedAt.toISOString(),
  }));
}

export async function adminModerateMagazine(ownerId: string, magazineId: string, action: unknown) {
  if (action !== 'unpublish') throw new AccountError('invalid_action', 'Unsupported moderation action.');
  return mutateUser(ownerId, (rec) => {
    const mag = rec.magazines.find((m) => m.id === magazineId);
    if (!mag) throw new AccountError('not_found', 'Magazine not found.', 404);
    mag.visibility = 'PRIVATE';
    mag.updatedAt = nowIso();
    rec.auditLog.push({ at: nowIso(), action: 'admin.moderated', detail: `Magazine ${mag.id} set to private` });
    return { ok: true };
  });
}

export async function adminListDeletionRequests() {
  const rows = await db.adminAuditLog.findMany({
    where: { action: 'account.deleted', entityType: 'User' },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return rows.map((r) => ({
    id: r.entityId || '',
    requestedAt: r.createdAt.toISOString(),
    completedAt: r.createdAt.toISOString(),
  }));
}

export function notificationTypes() {
  return NOTIFICATION_TYPES;
}

export function allowedBoxValue(key: string, value: string) {
  if (key === 'regions') return value.slice(0, 80);
  return value;
}
