// Run: pnpm seed:admin  (uses --env-file=.env)
// Creates the admin (never via signup) and, if DEMO_OPERATOR_PASSWORD is set, a demo operator for `pnpm seed:demo` in api/.
import { MongoClient } from 'mongodb';

const {
  ADMIN_SEED_NAME = 'Platform Admin', ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD, MONGODB_URI,
  DEMO_OPERATOR_EMAIL = 'operator@railbondhu.test', DEMO_OPERATOR_PASSWORD,
} = process.env;
if (!ADMIN_SEED_EMAIL || !ADMIN_SEED_PASSWORD || !MONGODB_URI) {
  console.error('Set ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD and MONGODB_URI in .env');
  process.exit(1);
}

// Wrapped in main(): tsx runs this file as CommonJS, which has no top-level await.
async function main(MONGODB_URI: string, ADMIN_SEED_EMAIL: string, ADMIN_SEED_PASSWORD: string) {
  const { auth } = await import('../src/lib/auth');
  const client = new MongoClient(MONGODB_URI);
  const users = client.db().collection('user');

  async function ensure(email: string, password: string, name: string, role: 'admin' | 'operator') {
    if (await users.findOne({ email: email.toLowerCase() })) return console.log(`${role} already exists:`, email);
    await auth.api.createUser({ body: { email, password, name, role } });
    console.log(`${role} created:`, email);
  }

  await ensure(ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD, ADMIN_SEED_NAME, 'admin');
  if (DEMO_OPERATOR_PASSWORD) await ensure(DEMO_OPERATOR_EMAIL, DEMO_OPERATOR_PASSWORD, 'Demo Rail Operator', 'operator');
  else console.log('DEMO_OPERATOR_PASSWORD not set: skipped demo operator.');

  await client.close();
}

main(MONGODB_URI, ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD).then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
