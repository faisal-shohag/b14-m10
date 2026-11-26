export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

/** Only same-site paths, so ?next= cannot bounce the user to another domain. */
export const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : null);
