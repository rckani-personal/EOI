// Starts the hourly event refresh and the daily content refresh when the Next.js server boots.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startEventsRefreshLoop } = await import('@/lib/events-server');
  startEventsRefreshLoop();
  const { startDailyRefreshLoop } = await import('@/lib/content-refresh');
  startDailyRefreshLoop();
}
