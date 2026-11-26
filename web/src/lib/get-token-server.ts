import 'server-only';
import { headers } from 'next/headers';
import { auth } from './auth';

/** Server components / actions: JWT for the Express API. */
export async function getTokenFromServer() {
  const res = await auth.api.getToken({ headers: await headers() });
  return res?.token ?? null;
}
