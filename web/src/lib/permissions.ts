import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements } from 'better-auth/plugins/admin/access';

export const statement = { ...defaultStatements } as const;

export const ac = createAccessControl(statement);

// Real authorization lives in the Express API; these only satisfy Better Auth's admin plugin.
export const roles = {
  passenger: ac.newRole({}),
  operator: ac.newRole({}),
  admin: ac.newRole({ ...adminAc.statements }),
};
