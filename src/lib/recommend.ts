import { library, libraryBySlug, type LibraryEntry } from '@/lib/library';
import type { UserAccountRecord } from '@/lib/account-store';

export const categorySlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
export const regionSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export interface Recommendation {
  story: LibraryEntry;
  reason: string;
  score: number;
}

export function recommendStories(rec: UserAccountRecord, limit = 6): Recommendation[] {
  if (!rec.preferences.personalizationEnabled) {
    return library.slice(0, limit).map((story) => ({ story, reason: 'Editor\'s pick', score: 0 }));
  }
  const followedCategories = new Set(
    rec.follows.filter((f) => f.kind === 'category').map((f) => f.slug),
  );
  const followedRegions = new Set(rec.follows.filter((f) => f.kind === 'region').map((f) => f.slug));
  const savedSlugs = new Set(rec.savedStories.map((s) => s.slug));
  const historySlugs = rec.preferences.readingHistoryEnabled
    ? new Set(rec.readingHistory.map((h) => h.slug))
    : new Set<string>();
  const savedCategories = new Set(
    [...savedSlugs, ...historySlugs].map((s) => libraryBySlug[s]?.category).filter(Boolean) as string[],
  );
  const savedRegions = new Set(
    [...savedSlugs, ...historySlugs].map((s) => libraryBySlug[s]?.region).filter(Boolean) as string[],
  );
  const interestRegions = new Set(rec.profile.regions);
  const interestLabels = new Set(Object.values(rec.profile.interests).flat());
  const relatedSlugs = new Set(
    [...savedSlugs, ...historySlugs].flatMap((s) => libraryBySlug[s]?.relatedIds || []),
  );

  const scored = library
    .filter((story) => !savedSlugs.has(story.slug))
    .map((story) => {
      let score = 0;
      let reason = '';
      if (followedCategories.has(categorySlug(story.category))) {
        score += 5;
        reason = `Because you follow ${story.category}`;
      }
      if (followedRegions.has(regionSlug(story.region))) {
        score += 4;
        reason = reason || `Because you follow ${story.region}`;
      }
      if (savedCategories.has(story.category)) {
        score += 2;
        reason = reason || `More in ${story.category}`;
      }
      if (savedRegions.has(story.region)) {
        score += 2;
        reason = reason || `More from ${story.region}`;
      }
      if (interestRegions.has(story.region)) {
        score += 1;
        reason = reason || `From a region you chose`;
      }
      if (interestLabels.has(story.category)) {
        score += 1;
        reason = reason || `Matches your interests`;
      }
      if (relatedSlugs.has(story.slug) || story.relatedIds.some((id) => savedSlugs.has(id) || historySlugs.has(id))) {
        score += 1;
        reason = reason || 'Related to a story you read';
      }
      return { story, score, reason: reason || 'A guide to start with' };
    })
    .sort((a, b) => b.score - a.score || a.story.title.localeCompare(b.story.title));

  return scored.slice(0, limit);
}

export function recommendEvents(rec: UserAccountRecord) {
  return rec.preferredLocations;
}
