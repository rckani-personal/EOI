// Daily content refresh. Refreshes events from Eventbrite, rotates the daily
// stories and cover images (by date), and clears the Next.js page cache so
// pages rebuild with fresh data.

import { refreshEventsNow } from '@/lib/events-server';
import type { RefreshResult } from '@/lib/event-ingest';
import { dayIndex } from '@/lib/daily';

const DAY_MS = 24 * 60 * 60 * 1000;

const globalState = globalThis as unknown as {
  __eoiDailyTimer?: NodeJS.Timeout;
  __eoiDailyStartupTimer?: NodeJS.Timeout;
  __eoiDailyRefreshing?: boolean;
};

function revalidatePages() {
  const paths = ['/', '/events', '/stories', '/magazines', '/directory'];
  void import('next/cache')
    .then(({ revalidatePath }) => {
      try {
        revalidatePath('/', 'layout');
      } catch {
        // Not in a request scope; ignore.
      }
      for (const path of paths) {
        try {
          revalidatePath(path, 'page');
        } catch {
          // Not in a request scope; ignore.
        }
      }
    })
    .catch((error) => {
      console.warn('[content] page cache revalidation skipped:', error instanceof Error ? error.message : String(error));
    });
}

export async function refreshAllContent(): Promise<RefreshResult> {
  const result = await refreshEventsNow();
  revalidatePages();
  console.log('[content] story rotation day:', dayIndex());
  return result;
}

export function startDailyRefreshLoop() {
  if (globalState.__eoiDailyTimer) return;
  const run = () => {
    if (globalState.__eoiDailyRefreshing) return;
    globalState.__eoiDailyRefreshing = true;
    refreshAllContent()
      .then((result) => console.log('[content] daily refresh finished:', JSON.stringify(result)))
      .catch((error) => console.error('[content] daily refresh failed:', error))
      .finally(() => {
        globalState.__eoiDailyRefreshing = false;
      });
  };
  globalState.__eoiDailyStartupTimer = setTimeout(run, 2 * 60 * 1000);
  globalState.__eoiDailyTimer = setInterval(run, DAY_MS);
}
