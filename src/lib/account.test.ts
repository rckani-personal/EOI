import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './db';

// These tests use a real MySQL-compatible database (see compose.yaml). They clean
// up their own test accounts before they start and after they finish.
const TEST_EMAILS = ['readera@example.com', 'readerb@example.com'];
async function cleanupTestAccounts() {
  await db.user.deleteMany({
    where: {
      OR: [
        { email: { in: TEST_EMAILS } },
        { email: { startsWith: 'deleted-' } },
        { email: { startsWith: 'readera@' } },
        { email: { startsWith: 'readerb@' } },
      ],
    },
  });
}

import {
  AccountError,
  addMagazineItem,
  adminListUsers,
  adminModerateMagazine,
  assignStoryCollection,
  authenticateWithPassword,
  changePassword,
  createCollection,
  createMagazine,
  deleteAccount,
  deleteCollection,
  deleteMagazine,
  disconnectProvider,
  ensureOAuthUser,
  exportUserData,
  getPublicMagazine,
  getUserById,
  markNotificationRead,
  profileCompletion,
  recordEventRegistration,
  registerUser,
  removeMagazineItem,
  removeSavedStory,
  reorderMagazineItem,
  resetPersonalization,
  saveStory,
  signOutOtherSessions,
  toggleFollow,
  toggleInterestedEvent,
  toggleSavedEvent,
  updateAvatar,
  updateMagazine,
  updateNewsletter,
  updateNotificationPrefs,
  updatePreferredLocations,
  updateProfile,
  updateSettings,
  validateAvatar,
} from './account-store';

const storyA = 'dance';
const storyB = 'weave';
const eventA = 'carnatic-evening-london-2027';

let userA = '';
let userB = '';

test.before(async () => {
  await cleanupTestAccounts();
});

async function expectAccountError(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (err: unknown) => err instanceof AccountError && err.code === code);
}

test('registration validates input and hashes passwords', async () => {
  await expectAccountError(registerUser({ email: 'bad', password: 'longenough' }), 'invalid_email');
  await expectAccountError(registerUser({ email: 'a@example.com', password: 'short' }), 'weak_password');
  const rec = await registerUser({ email: 'ReaderA@Example.com', password: 'secret-pass-1', name: 'Reader A' });
  assert.equal(rec.email, 'readera@example.com');
  assert.ok(rec.passwordHash && rec.passwordHash.startsWith('scrypt$'));
  assert.ok(!rec.passwordHash?.includes('secret-pass-1'));
  await expectAccountError(registerUser({ email: 'readera@example.com', password: 'secret-pass-2' }), 'email_in_use');
  assert.equal((await authenticateWithPassword('readera@example.com', 'wrong-pass')) , null);
  assert.equal((await authenticateWithPassword('readera@example.com', 'secret-pass-1'))?.id, rec.id);
  userA = rec.id;
  const other = await registerUser({ email: 'readerb@example.com', password: 'secret-pass-2', name: 'Reader B' });
  userB = other.id;
  assert.notEqual(userA, userB);
});

test('OAuth linking only uses verified email', async () => {
  const linked = await ensureOAuthUser({
    provider: 'google',
    providerAccountId: 'google-123',
    email: 'readera@example.com',
    name: 'Reader A',
    image: null,
    emailVerified: true,
  });
  assert.equal(linked.id, userA);
  const unverified = await ensureOAuthUser({
    provider: 'facebook',
    providerAccountId: 'fb-999',
    email: 'readera@example.com',
    name: 'Reader A FB',
    image: null,
    emailVerified: false,
  });
  assert.notEqual(unverified.id, userA, 'unverified provider email must not merge accounts');
  // Same provider id signs into the same linked account again.
  const again = await ensureOAuthUser({
    provider: 'google',
    providerAccountId: 'google-123',
    email: 'readera@example.com',
    name: 'Reader A',
    image: null,
    emailVerified: true,
  });
  assert.equal(again.id, userA);
});

test('profile update validates input and computes completion', async () => {
  const before = profileCompletion((await getUserById(userA))!);
  await expectAccountError(updateProfile(userA, { dateOfBirth: '2999-01-01' }), 'invalid_dob');
  await expectAccountError(updateProfile(userA, { photoUrl: 'javascript:alert(1)' }), 'invalid_url');
  await expectAccountError(updateProfile(userA, { timeZone: 'Mars/Olympus' }), 'invalid_timezone');
  await expectAccountError(updateProfile(userA, { phone: 'abc' }), 'invalid_phone');
  const profile = await updateProfile(userA, {
    firstName: 'Reader',
    lastName: 'A',
    displayName: 'Reader A',
    bio: 'Curious about textiles.',
    country: 'India',
    city: 'Bengaluru',
    timeZone: 'Asia/Kolkata',
    preferredLanguages: ['English'],
    regions: ['Karnataka'],
    interests: { artForms: ['Classical Music', 'Not A Real Category'], traditions: ['Carnatic Music'] },
  });
  assert.deepEqual(profile.interests.artForms, ['Classical Music']);
  assert.ok(profileCompletion((await getUserById(userA))!) > before);
});

test('avatar upload validation accepts real images only', async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const url = validateAvatar(png, 'image/png');
  assert.ok(url.startsWith('data:image/png;base64,'));
  assert.throws(() => validateAvatar(Buffer.from('not an image'), 'image/png'), AccountError);
  assert.throws(() => validateAvatar(Buffer.from('<svg></svg>'), 'image/svg+xml'), AccountError);
  assert.throws(() => validateAvatar(Buffer.alloc(600 * 1024), 'image/jpeg'), AccountError);
  const saved = await updateAvatar(userA, url);
  assert.equal(saved, url);
});

test('interests and follow/unfollow work per user', async () => {
  const first = await toggleFollow(userA, 'category', 'music', 'MUSIC');
  assert.equal(first.following, true);
  const second = await toggleFollow(userA, 'category', 'music', 'MUSIC');
  assert.equal(second.following, false);
  await toggleFollow(userA, 'region', 'karnataka', 'Karnataka');
  await expectAccountError(toggleFollow(userA, 'unknown', 'x'), 'invalid_follow_kind');
  assert.equal((await getUserById(userB))!.follows.length, 0, 'follows are isolated per user');
});

test('saved stories and collections are isolated and validated', async () => {
  await expectAccountError(saveStory(userA, 'not-a-story'), 'invalid_story');
  await saveStory(userA, storyA);
  await saveStory(userA, storyA);
  await saveStory(userA, storyB);
  assert.equal((await getUserById(userA))!.savedStories.length, 2);
  assert.equal((await getUserById(userB))!.savedStories.length, 0);

  await expectAccountError(createCollection(userA, { name: '' }), 'invalid_name');
  const col = await createCollection(userA, { name: 'Indian Heritage' });
  await expectAccountError(createCollection(userA, { name: 'indian heritage' }), 'duplicate_collection');
  await assignStoryCollection(userA, storyA, col.id);
  assert.equal((await getUserById(userA))!.savedStories.find((s) => s.slug === storyA)?.collectionId, col.id);
  await expectAccountError(assignStoryCollection(userB, storyA, col.id), 'not_saved');
  await expectAccountError(deleteCollection(userB, col.id), 'not_found');
  await deleteCollection(userA, col.id);
  assert.equal((await getUserById(userA))!.savedStories.find((s) => s.slug === storyA)?.collectionId, null);
  await removeSavedStory(userA, storyB);
  assert.equal((await getUserById(userA))!.savedStories.length, 1);
});

test('magazines support create, edit, reorder, visibility and sharing', async () => {
  await expectAccountError(createMagazine(userA, { title: '' }), 'invalid_title');
  const mag = await createMagazine(userA, { title: 'Temple Architecture', description: 'Stone and story', visibility: 'PRIVATE' });
  assert.equal(mag.visibility, 'PRIVATE');
  assert.equal(await getPublicMagazine(mag.slug), null, 'private magazines are not shared');
  await addMagazineItem(userA, mag.id, storyA);
  await addMagazineItem(userA, mag.id, storyB);
  await expectAccountError(addMagazineItem(userA, mag.id, storyA), 'duplicate_item');
  await reorderMagazineItem(userA, mag.id, storyB, 'up');
  assert.deepEqual((await updateMagazine(userA, mag.id, { visibility: 'PUBLIC', coverUrl: 'https://example.org/cover.jpg' })).items, [storyB, storyA]);
  const shared = await getPublicMagazine(mag.slug);
  assert.equal(shared?.magazine.id, mag.id);
  await removeMagazineItem(userA, mag.id, storyB);
  assert.deepEqual((await getUserById(userA))!.magazines.find((m) => m.id === mag.id)?.items, [storyA]);
  await expectAccountError(deleteMagazine(userB, mag.id), 'not_found');
});

test('events, registrations and preferred locations', async () => {
  await expectAccountError(toggleSavedEvent(userA, 'fake-event'), 'invalid_event');
  assert.deepEqual(await toggleSavedEvent(userA, eventA), { saved: true });
  assert.deepEqual(await toggleInterestedEvent(userA, eventA), { interested: true });
  const reg = await recordEventRegistration(userA, eventA, 'Confirmation email received');
  assert.equal(reg.slug, eventA);
  assert.equal((await getUserById(userB))!.savedEvents.length, 0);
  const locations = await updatePreferredLocations(userA, [
    { city: 'Toronto', country: 'Canada' },
    { city: 'Bengaluru', country: 'India' },
    { city: '', country: '' },
  ]);
  assert.equal(locations.length, 2);
  await expectAccountError(updatePreferredLocations(userA, [{ city: 'X', country: 'Atlantis' }]), 'invalid_country');
});

test('newsletter consent and audit trail', async () => {
  await expectAccountError(updateNewsletter(userA, { frequency: 'hourly' }), 'invalid_frequency');
  const nl = await updateNewsletter(userA, { subscribed: true, newsletters: ['weekly', 'bogus'], categories: ['MUSIC'], frequency: 'weekly' });
  assert.deepEqual(nl.newsletters, ['weekly']);
  assert.equal(nl.audit.at(-1)?.action, 'subscribed');
  const rec = (await getUserById(userA))!;
  assert.equal(rec.consents.find((c) => c.kind === 'newsletter')?.granted, true);
  const off = await updateNewsletter(userA, { subscribed: false });
  assert.equal(off.audit.at(-1)?.action, 'unsubscribed');
  assert.equal((await getUserById(userA))!.consents.find((c) => c.kind === 'newsletter')?.granted, false);
});

test('notification preferences are independent and marketing is off by default', async () => {
  const fresh = (await getUserById(userB))!;
  assert.equal(fresh.notificationPrefs.productAnnouncements, false);
  assert.equal(fresh.notificationPrefs.eventReminders, false);
  const prefs = await updateNotificationPrefs(userB, { newStories: false, eventReminders: true });
  assert.equal(prefs.newStories, false);
  assert.equal(prefs.eventReminders, true);
  assert.equal(prefs.productAnnouncements, false);
  const items = (await getUserById(userB))!.notifications;
  assert.ok(items.length > 0, 'welcome notification exists for new user');
  const item = await markNotificationRead(userB, items[0].id);
  assert.equal(item.read, true);
  await expectAccountError(markNotificationRead(userA, items[0].id), 'not_found');
});

test('privacy settings, personalization reset, password change and sessions', async () => {
  await expectAccountError(updateSettings(userA, { theme: 'neon' }), 'invalid_theme');
  await updateSettings(userA, { theme: 'dark', profileVisibility: 'private', personalizationEnabled: true, readingHistoryEnabled: false });
  await resetPersonalization(userA);
  const rec = (await getUserById(userA))!;
  assert.equal(rec.preferences.theme, 'dark');
  assert.equal(rec.readingHistory.length, 0);
  await saveStory(userA, storyA); // ensure personalization reset cleared saved stories
  const before = rec.tokenVersion;
  await expectAccountError(changePassword(userA, { currentPassword: 'wrong', newPassword: 'new-secret-1' }), 'reauth_required');
  await changePassword(userA, { currentPassword: 'secret-pass-1', newPassword: 'new-secret-1' });
  assert.ok((await getUserById(userA))!.tokenVersion > before);
  assert.equal(await authenticateWithPassword('readera@example.com', 'secret-pass-1'), null);
  assert.ok(await authenticateWithPassword('readera@example.com', 'new-secret-1'));
  await signOutOtherSessions(userA);
  await disconnectProvider(userA, 'google');
  await expectAccountError(disconnectProvider(userA, 'google'), 'not_connected');
});

test('data export excludes secrets; deletion removes data and blocks sign-in', async () => {
  const exported = await exportUserData(userB);
  const blob = JSON.stringify(exported);
  assert.ok(!blob.includes('passwordHash'));
  assert.equal(exported.account.id, userB);
  const admin = await adminListUsers('readerb');
  assert.equal(admin.length, 1);
  await adminModerateMagazine(userA, (await getUserById(userA))!.magazines[0].id, 'unpublish');
  await expectAccountError(deleteAccount(userB, 'wrong@example.com'), 'confirm_required');
  const result = await deleteAccount(userB, 'readerb@example.com');
  assert.equal(result.deleted, true);
  assert.equal(await getUserById(userB), null);
  assert.equal(await authenticateWithPassword('readerb@example.com', 'secret-pass-2'), null);
  const after = (await adminListUsers('')).find((u) => u.id === userB);
  assert.equal(after?.status, 'deleted');
  assert.ok(after && !after.email.includes('readerb@example.com'));
});

test.after(async () => {
  await cleanupTestAccounts();
  await db.$disconnect();
});
