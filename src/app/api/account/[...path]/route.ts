import { auth } from '@/auth';
import { AccountError, validateAvatar } from '@/lib/account-store';
import * as store from '@/lib/account-store';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) => Response.json(data, { status });

async function userId() {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return null;
  const rec = await store.getUserById(uid);
  return rec && rec.status === 'active' ? rec.id : null;
}

async function readBody(request: Request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    try {
      const body = await request.json();
      return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    } catch {
      throw new AccountError('invalid_json', 'The request body is not valid JSON.');
    }
  }
  if (type.includes('multipart/form-data')) {
    const fd = await request.formData();
    const body: Record<string, unknown> = {};
    for (const key of new Set(fd.keys())) {
      const all = fd.getAll(key);
      body[key] = all.length > 1 ? all : all[0];
    }
    return body;
  }
  return {};
}

function fail(error: unknown) {
  if (error instanceof AccountError) return json({ ok: false, error: error.code, message: error.message }, error.status);
  return json({ ok: false, error: 'server_error', message: 'Something went wrong.' }, 500);
}

function privateView(rec: store.UserAccountRecord) {
  return {
    account: {
      id: rec.id,
      email: rec.email,
      role: rec.role,
      createdAt: rec.createdAt,
      status: rec.status,
      accounts: rec.accounts.map((a) => ({ provider: a.provider, connectedAt: a.connectedAt })),
      hasPassword: Boolean(rec.passwordHash),
    },
    profile: rec.profile,
    preferences: rec.preferences,
    profileCompletion: store.profileCompletion(rec),
  };
}

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const segments = path || [];
  const route = segments.join('/');
  const method = request.method.toUpperCase();

  const admin = await store.isAdmin((await userId()) || '');
  if (route.startsWith('admin/')) {
    if (!admin) return json({ ok: false, error: 'forbidden' }, 403);
    if (route === 'admin/users' && method === 'GET') {
      return json({ users: await store.adminListUsers(new URL(request.url).searchParams.get('q') || '') });
    }
    if (route === 'admin/magazines' && method === 'GET') {
      return json({ magazines: await store.adminListPublicMagazines() });
    }
    if (route === 'admin/newsletter' && method === 'GET') {
      return json({ overview: await store.adminNewsletterOverview() });
    }
    if (route === 'admin/users/status' && method === 'PUT') {
      const body = await readBody(request);
      return json({ ok: true, user: await store.adminSetUserStatus(String(body.userId || ''), body.status) });
    }
    if (route === 'admin/magazines/moderate' && method === 'POST') {
      const body = await readBody(request);
      return json(await store.adminModerateMagazine(String(body.ownerId || ''), String(body.magazineId || ''), body.action));
    }
    return json({ ok: false, error: 'not_found' }, 404);
  }

  const uid = await userId();
  if (!uid) return json({ ok: false, error: 'unauthorized' }, 401);

  try {
    if (route === 'profile' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, ...privateView(rec!) });
    }
    if (route === 'profile' && method === 'PUT') {
      const body = await readBody(request);
      const profile = await store.updateProfile(uid, body);
      return json({ ok: true, profile });
    }
    if (route === 'profile/avatar' && method === 'POST') {
      const type = request.headers.get('content-type') || '';
      let dataUrl: string;
      if (type.includes('multipart/form-data')) {
        const fd = await request.formData();
        const file = fd.get('avatar');
        if (!(file instanceof File)) throw new AccountError('invalid_avatar', 'Choose an image file.');
        dataUrl = validateAvatar(Buffer.from(await file.arrayBuffer()), file.type);
      } else {
        const body = await readBody(request);
        const raw = String(body.dataUrl || '');
        const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(raw);
        if (!match) throw new AccountError('invalid_avatar', 'Send an image file or a base64 data URL.');
        dataUrl = validateAvatar(Buffer.from(match[2], 'base64'), match[1]);
      }
      const photoUrl = await store.updateAvatar(uid, dataUrl);
      return json({ ok: true, photoUrl });
    }
    if (route === 'interests' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, interests: rec!.profile.interests, regions: rec!.profile.regions, preferredLanguages: rec!.profile.preferredLanguages, follows: rec!.follows });
    }
    if (route === 'interests' && method === 'PUT') {
      const body = await readBody(request);
      const profile = await store.updateProfile(uid, {
        interests: body.interests,
        regions: body.regions,
        preferredLanguages: body.preferredLanguages,
      });
      return json({ ok: true, interests: profile.interests, regions: profile.regions, preferredLanguages: profile.preferredLanguages });
    }
    if (route === 'follow' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, ...(await store.toggleFollow(uid, body.kind, body.slug, body.label)) });
    }
    if (route === 'follow' && method === 'DELETE') {
      const url = new URL(request.url);
      const body = await readBody(request);
      const kind = body.kind ?? url.searchParams.get('kind');
      const slug = body.slug ?? url.searchParams.get('slug');
      const result = await store.toggleFollow(uid, kind, slug);
      return json({ ok: true, ...result });
    }
    if (route === 'saved-stories' && method === 'GET') {
      const rec = await store.getUserById(uid);
      const url = new URL(request.url);
      const collectionId = url.searchParams.get('collectionId');
      const stories = collectionId
        ? rec!.savedStories.filter((s) => s.collectionId === collectionId)
        : rec!.savedStories;
      return json({ ok: true, savedStories: stories, collections: rec!.collections });
    }
    if (route === 'saved-stories' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, savedStory: await store.saveStory(uid, body.slug, body.collectionId) }, 201);
    }
    if (segments[0] === 'saved-stories' && segments.length === 2 && method === 'DELETE') {
      return json({ ok: true, ...(await store.removeSavedStory(uid, segments[1])) });
    }
    if (route === 'collections' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, collections: rec!.collections });
    }
    if (route === 'collections' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, collection: await store.createCollection(uid, body) }, 201);
    }
    if (segments[0] === 'collections' && segments.length === 2) {
      if (method === 'PUT') return json({ ok: true, collection: await store.updateCollection(uid, segments[1], await readBody(request)) });
      if (method === 'DELETE') return json({ ok: true, ...(await store.deleteCollection(uid, segments[1])) });
    }
    if (route === 'magazines' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, magazines: rec!.magazines });
    }
    if (route === 'magazines' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, magazine: await store.createMagazine(uid, body) }, 201);
    }
    if (segments[0] === 'magazines' && segments.length === 2) {
      if (method === 'PUT') return json({ ok: true, magazine: await store.updateMagazine(uid, segments[1], await readBody(request)) });
      if (method === 'DELETE') return json({ ok: true, ...(await store.deleteMagazine(uid, segments[1])) });
    }
    if (segments[0] === 'magazines' && segments[2] === 'items' && method === 'POST') {
      const body = await readBody(request);
      if (body.reorder) {
        return json({ ok: true, magazine: await store.reorderMagazineItem(uid, segments[1], String(body.slug || ''), String(body.reorder)) });
      }
      if (body.remove) {
        return json({ ok: true, magazine: await store.removeMagazineItem(uid, segments[1], String(body.slug || '')) });
      }
      return json({ ok: true, magazine: await store.addMagazineItem(uid, segments[1], body.slug) });
    }
    if (route === 'events' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({
        ok: true,
        savedEvents: rec!.savedEvents,
        interestedEvents: rec!.interestedEvents,
        registeredEvents: rec!.registeredEvents,
        followedOrganizers: rec!.followedOrganizers,
        followedVenues: rec!.followedVenues,
        preferredLocations: rec!.preferredLocations,
      });
    }
    if (route === 'events/saved' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, ...(await store.toggleSavedEvent(uid, body.slug)) });
    }
    if (route === 'events/interested' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, ...(await store.toggleInterestedEvent(uid, body.slug)) });
    }
    if (route === 'events/registered' && method === 'POST') {
      const body = await readBody(request);
      return json({ ok: true, registration: await store.recordEventRegistration(uid, body.slug, body.note) }, 201);
    }
    if (route === 'events/locations' && method === 'PUT') {
      const body = await readBody(request);
      return json({ ok: true, preferredLocations: await store.updatePreferredLocations(uid, body.locations) });
    }
    if (segments[0] === 'events' && segments.length === 2 && method === 'DELETE') {
      return json({ ok: true, ...(await store.removeEventLink(uid, segments[1])) });
    }
    if (route === 'newsletter' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, newsletter: rec!.newsletter });
    }
    if (route === 'newsletter' && method === 'PUT') {
      const body = await readBody(request);
      return json({ ok: true, newsletter: await store.updateNewsletter(uid, body) });
    }
    if (route === 'notifications' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, preferences: rec!.notificationPrefs, notifications: rec!.notifications });
    }
    if (route === 'notifications/preferences' && method === 'PUT') {
      const body = await readBody(request);
      return json({ ok: true, preferences: await store.updateNotificationPrefs(uid, body) });
    }
    if (segments[0] === 'notifications' && segments[2] === 'read' && method === 'POST') {
      return json({ ok: true, notification: await store.markNotificationRead(uid, segments[1]) });
    }
    if (route === 'notifications/read-all' && method === 'POST') {
      return json(await store.markAllNotificationsRead(uid));
    }
    if (route === 'settings' && method === 'GET') {
      const rec = await store.getUserById(uid);
      return json({ ok: true, ...privateView(rec!), consents: rec!.consents });
    }
    if (route === 'settings' && method === 'PUT') {
      const body = await readBody(request);
      return json({ ok: true, preferences: await store.updateSettings(uid, body) });
    }
    if (route === 'data-export' && method === 'POST') {
      return json({ ok: true, export: await store.exportUserData(uid) });
    }
    if (route === 'delete' && method === 'DELETE') {
      const body = await readBody(request);
      return json({ ok: true, ...(await store.deleteAccount(uid, body.confirmation)) });
    }
    if (route === 'account' && method === 'DELETE') {
      const body = await readBody(request);
      return json({ ok: true, ...(await store.deleteAccount(uid, body.confirmation)) });
    }
    return json({ ok: false, error: 'not_found' }, 404);
  } catch (error) {
    return fail(error);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
