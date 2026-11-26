import { authClient } from './auth-client';

/** Client components: JWT for the Express API (Authorization: Bearer). */
export async function getTokenFromClient() {
  const { data } = await authClient.token();
  return data?.token ?? null;
}
