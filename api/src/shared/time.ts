/**
 * Trains run on Bangladesh time (UTC+6, no DST), so a fixed offset is exact.
 * shortcut: single fixed zone; upgrade to Intl time zones if routes ever cross zones.
 */
const OFFSET = '+06:00';
const OFFSET_MS = 6 * 3600_000;

export const serviceToday = () => new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);

export const atLocal = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00${OFFSET}`);

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Depart and arrive instants for a service day; arrival rolls to the next day when it is not after departure. */
export function tripTimes(day: string, departTime: string, arriveTime: string) {
  const departAt = atLocal(day, departTime);
  const arriveAt = atLocal(arriveTime > departTime ? day : addDays(day, 1), arriveTime);
  return { departAt, arriveAt };
}
