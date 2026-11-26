/** One JSON line per event: easy to grep locally and to ship to any log service later. */
type Level = 'info' | 'warn' | 'error';

export function logEvent(level: Level, event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...data });
  (level === 'error' ? console.error : level === 'warn' ? console.warn : console.log)(line);
}
