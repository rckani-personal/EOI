// Daily rotation helpers. The date gives a stable seed for one UTC day, so
// every server render on that day shows the same stories and images, and the
// next day shows a new selection.

export const DAY_MS = 24 * 60 * 60 * 1000;

export function dayIndex(date: Date = new Date()): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / DAY_MS,
  );
}

// Small deterministic hash (FNV-1a) of a slug and the day number.
export function dailyHash(slug: string, day: number): number {
  let hash = (2166136261 ^ day) >>> 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Same items, in a new order each day.
export function dailyOrder<T extends { slug: string }>(items: T[], day: number = dayIndex()): T[] {
  return [...items].sort((a, b) => dailyHash(a.slug, day) - dailyHash(b.slug, day));
}

// Pick the lead story and the side story for the day.
export function dailyFeatured<T extends { slug: string }>(
  items: T[],
  day: number = dayIndex(),
): { main: T; side: T } | null {
  if (items.length < 2) return null;
  const ordered = dailyOrder(items, day);
  return { main: ordered[0], side: ordered[1] };
}
