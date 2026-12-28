'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AccountError, deleteAccount, validateAvatar } from '@/lib/account-store';
import * as store from '@/lib/account-store';
import { INTEREST_GROUPS } from '@/lib/account-options';
import { currentUser, safeNextPath } from '@/lib/session';
import { signOutUser } from '@/lib/auth-actions';
import { unstable_update } from '@/auth';

function list(fd: FormData, name: string): string[] {
  return fd.getAll(name).filter((v): v is string => typeof v === 'string');
}
function text(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === 'string' ? v : '';
}
function back(fd: FormData, fallback: string) {
  return safeNextPath(text(fd, 'returnTo'), fallback);
}
function okTo(path: string, status: string): never {
  redirect(`${path}${path.includes('?') ? '&' : '?'}status=${encodeURIComponent(status)}`);
}
function failTo(path: string, error: unknown): never {
  const code = error instanceof AccountError ? error.code : 'failed';
  redirect(`${path}${path.includes('?') ? '&' : '?'}error=${encodeURIComponent(code)}`);
}
function refreshAccount() {
  revalidatePath('/account', 'layout');
}

async function uid() {
  const rec = await currentUser();
  if (!rec) redirect('/sign-in?reason=signin');
  return rec.id;
}

export async function saveProfileAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/profile');
  const interests: Record<string, string[]> = {};
  for (const group of INTEREST_GROUPS) interests[group.key] = list(fd, `interest:${group.key}`);
  try {
    await store.updateProfile(id, {
      firstName: text(fd, 'firstName'),
      lastName: text(fd, 'lastName'),
      displayName: text(fd, 'displayName'),
      bio: text(fd, 'bio'),
      dateOfBirth: text(fd, 'dateOfBirth'),
      gender: text(fd, 'gender'),
      email: text(fd, 'email'),
      phone: text(fd, 'phone'),
      country: text(fd, 'country'),
      state: text(fd, 'state'),
      city: text(fd, 'city'),
      timeZone: text(fd, 'timeZone'),
      preferredLanguages: list(fd, 'preferredLanguages'),
      regions: list(fd, 'regions'),
      interests,
    });
    refreshAccount();
    okTo(target, 'profile-saved');
  } catch (error) {
    failTo(target, error);
  }
}

export async function uploadAvatarAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/profile');
  try {
    const file = fd.get('avatar');
    if (!(file instanceof File)) throw new AccountError('invalid_avatar', 'Choose an image file.');
    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUrl = validateAvatar(buffer, file.type);
    await store.updateAvatar(id, dataUrl);
    refreshAccount();
    okTo(target, 'avatar-saved');
  } catch (error) {
    failTo(target, error);
  }
}

export async function removeAvatarAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/profile');
  try {
    await store.removeAvatar(id);
    refreshAccount();
    okTo(target, 'avatar-removed');
  } catch (error) {
    failTo(target, error);
  }
}

export async function saveInterestsAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/profile');
  const interests: Record<string, string[]> = {};
  for (const group of INTEREST_GROUPS) interests[group.key] = list(fd, `interest:${group.key}`);
  try {
    await store.updateProfile(id, {
      interests,
      regions: fd.has('regionsPresent') ? list(fd, 'regions') : undefined,
      preferredLanguages: fd.has('languagesPresent') ? list(fd, 'preferredLanguages') : undefined,
    });
    refreshAccount();
    okTo(target, 'interests-saved');
  } catch (error) {
    failTo(target, error);
  }
}

export async function toggleFollowAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/my-expressions');
  try {
    await store.toggleFollow(id, text(fd, 'kind'), text(fd, 'slug'), text(fd, 'label'));
    refreshAccount();
    okTo(target, 'follow-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function saveStoryAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.saveStory(id, text(fd, 'slug'));
    refreshAccount();
    okTo(target, 'story-saved');
  } catch (error) {
    failTo(target, error);
  }
}

export async function removeStoryAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.removeSavedStory(id, text(fd, 'slug'));
    refreshAccount();
    okTo(target, 'story-removed');
  } catch (error) {
    failTo(target, error);
  }
}

export async function assignCollectionAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.assignStoryCollection(id, text(fd, 'slug'), text(fd, 'collectionId'));
    refreshAccount();
    okTo(target, 'collection-assigned');
  } catch (error) {
    failTo(target, error);
  }
}

export async function createCollectionAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.createCollection(id, { name: text(fd, 'name'), description: text(fd, 'description') });
    refreshAccount();
    okTo(target, 'collection-created');
  } catch (error) {
    failTo(target, error);
  }
}

export async function updateCollectionAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.updateCollection(id, text(fd, 'id'), { name: text(fd, 'name'), description: text(fd, 'description') });
    refreshAccount();
    okTo(target, 'collection-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function deleteCollectionAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/saved-stories');
  try {
    await store.deleteCollection(id, text(fd, 'id'));
    refreshAccount();
    okTo(target, 'collection-deleted');
  } catch (error) {
    failTo(target, error);
  }
}

export async function createMagazineAction(fd: FormData) {
  const id = await uid();
  try {
    await store.createMagazine(id, {
      title: text(fd, 'title'),
      description: text(fd, 'description'),
      visibility: text(fd, 'visibility') || undefined,
    });
    refreshAccount();
    okTo('/account/magazines', 'magazine-created');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function updateMagazineAction(fd: FormData) {
  const id = await uid();
  try {
    await store.updateMagazine(id, text(fd, 'id'), {
      title: text(fd, 'title'),
      description: text(fd, 'description'),
      coverUrl: text(fd, 'coverUrl'),
      visibility: text(fd, 'visibility'),
    });
    refreshAccount();
    okTo('/account/magazines', 'magazine-saved');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function deleteMagazineAction(fd: FormData) {
  const id = await uid();
  try {
    await store.deleteMagazine(id, text(fd, 'id'));
    refreshAccount();
    okTo('/account/magazines', 'magazine-deleted');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function addMagazineItemAction(fd: FormData) {
  const id = await uid();
  try {
    await store.addMagazineItem(id, text(fd, 'id'), text(fd, 'slug'));
    refreshAccount();
    okTo('/account/magazines', 'story-added');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function removeMagazineItemAction(fd: FormData) {
  const id = await uid();
  try {
    await store.removeMagazineItem(id, text(fd, 'id'), text(fd, 'slug'));
    refreshAccount();
    okTo('/account/magazines', 'story-removed');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function reorderMagazineItemAction(fd: FormData) {
  const id = await uid();
  try {
    await store.reorderMagazineItem(id, text(fd, 'id'), text(fd, 'slug'), text(fd, 'direction'));
    refreshAccount();
    okTo('/account/magazines', 'order-saved');
  } catch (error) {
    failTo('/account/magazines', error);
  }
}

export async function toggleSavedEventAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/events');
  try {
    await store.toggleSavedEvent(id, text(fd, 'slug'));
    refreshAccount();
    okTo(target, 'event-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function toggleInterestedEventAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/events');
  try {
    await store.toggleInterestedEvent(id, text(fd, 'slug'));
    refreshAccount();
    okTo(target, 'event-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function registerEventAction(fd: FormData) {
  const id = await uid();
  try {
    await store.recordEventRegistration(id, text(fd, 'slug'), text(fd, 'note'));
    refreshAccount();
    okTo('/account/events', 'registration-recorded');
  } catch (error) {
    failTo('/account/events', error);
  }
}

export async function removeEventLinkAction(fd: FormData) {
  const id = await uid();
  try {
    await store.removeEventLink(id, text(fd, 'slug'));
    refreshAccount();
    okTo('/account/events', 'event-removed');
  } catch (error) {
    failTo('/account/events', error);
  }
}

export async function toggleOrganizerAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/events');
  try {
    await store.toggleFollowedOrganizer(id, text(fd, 'name'));
    refreshAccount();
    okTo(target, 'organizer-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function toggleVenueAction(fd: FormData) {
  const id = await uid();
  const target = back(fd, '/account/events');
  try {
    await store.toggleFollowedVenue(id, text(fd, 'name'));
    refreshAccount();
    okTo(target, 'venue-updated');
  } catch (error) {
    failTo(target, error);
  }
}

export async function savePreferredLocationsAction(fd: FormData) {
  const id = await uid();
  try {
    const cities = list(fd, 'locationCity');
    const countries = list(fd, 'locationCountry');
    const locations = cities
      .map((city, i) => ({ city: city.trim(), country: (countries[i] || '').trim() }))
      .filter((l) => l.city || l.country);
    await store.updatePreferredLocations(id, locations);
    refreshAccount();
    okTo('/account/events', 'locations-saved');
  } catch (error) {
    failTo('/account/events', error);
  }
}

export async function saveNewsletterAction(fd: FormData) {
  const id = await uid();
  try {
    await store.updateNewsletter(id, {
      subscribed: fd.get('subscribed') === 'on' || text(fd, 'intent') === 'subscribe',
      newsletters: list(fd, 'newsletters'),
      categories: list(fd, 'categories'),
      regions: list(fd, 'regions'),
      language: text(fd, 'language'),
      frequency: text(fd, 'frequency'),
      emailPreferences: fd.get('emailPreferences') === 'on',
    });
    refreshAccount();
    okTo('/account/newsletter', 'newsletter-saved');
  } catch (error) {
    failTo('/account/newsletter', error);
  }
}

export async function saveNotificationPrefsAction(fd: FormData) {
  const id = await uid();
  try {
    const input: Record<string, boolean> = {};
    for (const key of ['newStories', 'newEvents', 'eventReminders', 'newsletter', 'followedUpdates', 'productAnnouncements']) {
      input[key] = fd.get(key) === 'on';
    }
    await store.updateNotificationPrefs(id, input);
    refreshAccount();
    okTo('/account/notifications', 'preferences-saved');
  } catch (error) {
    failTo('/account/notifications', error);
  }
}

export async function markNotificationReadAction(fd: FormData) {
  const id = await uid();
  try {
    await store.markNotificationRead(id, text(fd, 'id'));
    refreshAccount();
    okTo('/account/notifications', 'notification-read');
  } catch (error) {
    failTo('/account/notifications', error);
  }
}

export async function markAllNotificationsReadAction() {
  const id = await uid();
  try {
    await store.markAllNotificationsRead(id);
    refreshAccount();
    okTo('/account/notifications', 'all-read');
  } catch (error) {
    failTo('/account/notifications', error);
  }
}

export async function clearHistoryAction() {
  const id = await uid();
  try {
    await store.clearReadingHistory(id);
    refreshAccount();
    okTo('/account/my-expressions', 'history-cleared');
  } catch (error) {
    failTo('/account/my-expressions', error);
  }
}

export async function resetPersonalizationAction() {
  const id = await uid();
  try {
    await store.resetPersonalization(id);
    refreshAccount();
    okTo('/account/settings', 'personalization-reset');
  } catch (error) {
    failTo('/account/settings', error);
  }
}

export async function saveSettingsAction(fd: FormData) {
  const id = await uid();
  try {
    const input: Record<string, unknown> = {};
    if (fd.has('language')) input.language = text(fd, 'language');
    if (fd.has('dateFormat')) input.dateFormat = text(fd, 'dateFormat');
    if (fd.has('timeFormat')) input.timeFormat = text(fd, 'timeFormat');
    if (fd.has('theme')) input.theme = text(fd, 'theme');
    if (fd.has('contentDisplay')) input.contentDisplay = text(fd, 'contentDisplay');
    if (fd.has('privacyForm')) {
      input.personalizationEnabled = fd.get('personalizationEnabled') === 'on';
      input.readingHistoryEnabled = fd.get('readingHistoryEnabled') === 'on';
      input.profileVisibility = text(fd, 'profileVisibility');
      input.publicMagazinesDefault = fd.get('publicMagazinesDefault') === 'on';
      input['consent:analytics'] = fd.get('consentAnalytics') === 'on';
    }
    const updated = await store.updateSettings(id, input);
    if (fd.has('theme')) {
      const jar = await cookies();
      jar.set('eoi-theme', updated.theme, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    }
    refreshAccount();
    okTo('/account/settings', 'settings-saved');
  } catch (error) {
    failTo('/account/settings', error);
  }
}

export async function changePasswordAction(fd: FormData) {
  const id = await uid();
  try {
    await store.changePassword(id, {
      currentPassword: text(fd, 'currentPassword'),
      newPassword: text(fd, 'newPassword'),
    });
    await unstable_update({});
    refreshAccount();
    okTo('/account/settings', 'password-changed');
  } catch (error) {
    failTo('/account/settings', error);
  }
}

export async function signOutOtherSessionsAction() {
  const id = await uid();
  try {
    await store.signOutOtherSessions(id);
    await unstable_update({});
    refreshAccount();
    okTo('/account/settings', 'sessions-revoked');
  } catch (error) {
    failTo('/account/settings', error);
  }
}

export async function disconnectProviderAction(fd: FormData) {
  const id = await uid();
  try {
    await store.disconnectProvider(id, text(fd, 'provider'));
    refreshAccount();
    okTo('/account/settings', 'provider-disconnected');
  } catch (error) {
    failTo('/account/settings', error);
  }
}

export async function deleteAccountAction(fd: FormData) {
  const rec = await currentUser();
  if (!rec) redirect('/sign-in?reason=signin');
  try {
    if (rec.passwordHash) {
      const ok = await store.verifyPassword(text(fd, 'password'), rec.passwordHash);
      if (!ok) throw new AccountError('reauth_required', 'Enter your password to confirm account deletion.', 403);
    }
    await deleteAccount(rec.id, text(fd, 'confirmation'));
  } catch (error) {
    failTo('/account/settings', error);
  }
  await signOutUser();
}

// ---- Admin ----------------------------------------------------------------

async function adminId() {
  const rec = await currentUser();
  if (!rec || rec.role !== 'ADMIN') redirect('/account');
  return rec.id;
}

export async function adminSetStatusAction(fd: FormData) {
  await adminId();
  try {
    await store.adminSetUserStatus(text(fd, 'userId'), text(fd, 'status'));
    okTo('/account/admin', 'status-saved');
  } catch (error) {
    failTo('/account/admin', error);
  }
}

export async function adminModerateMagazineAction(fd: FormData) {
  await adminId();
  try {
    await store.adminModerateMagazine(text(fd, 'ownerId'), text(fd, 'magazineId'), text(fd, 'action'));
    okTo('/account/admin', 'magazine-moderated');
  } catch (error) {
    failTo('/account/admin', error);
  }
}
