export const bdt = (n: number) => `৳${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const formatDate = (d: string | Date) => dateFmt.format(new Date(d));
export const formatDateTime = (d: string | Date) => dateTimeFmt.format(new Date(d));


export const initials = (name?: string | null) =>
  (name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';

// Trains run on Bangladesh time; render in that zone whatever the viewer's device says.
const TZ = 'Asia/Dhaka';
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });
const longDateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
export const formatTime = (d: string | Date) => timeFmt.format(new Date(d));
export const formatLongDate = (d: string | Date) => longDateFmt.format(new Date(d));

/** "5h 10m" between two instants. */
export function duration(from: string | Date, to: string | Date) {
  const mins = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000);
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

/** YYYY-MM-DD for today in Dhaka (the date picker's minimum). */
export const todayInDhaka = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);

/** Seat classes as Bangladesh Railway names them. */
export const CLASS_LABEL: Record<string, string> = {
  AC_B: 'AC Berth',
  AC_S: 'AC Seat',
  SNIGDHA: 'Snigdha',
  S_CHAIR: 'Shovan Chair',
  SHOVAN: 'Shovan',
  F_BERTH: 'First Berth',
};
export const classLabel = (c: string) => CLASS_LABEL[c] ?? c.replace(/_/g, ' ');
