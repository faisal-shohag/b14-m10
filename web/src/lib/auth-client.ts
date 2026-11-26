import { createAuthClient } from 'better-auth/react';
import { adminClient, inferAdditionalFields, jwtClient } from 'better-auth/client/plugins';
import type { auth } from './auth';
import { ac, roles } from './permissions';

export const authClient = createAuthClient({
  plugins: [adminClient({ ac, roles }), jwtClient(), inferAdditionalFields<typeof auth>()],
});
