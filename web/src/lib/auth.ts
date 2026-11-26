import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { admin, jwt } from 'better-auth/plugins';
import { nextCookies } from 'better-auth/next-js';
import { MongoClient } from 'mongodb';
import { ac, roles } from './permissions';

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db(); // database name comes from MONGODB_URI; API must use the same one

const baseURL = process.env.BETTER_AUTH_URL as string;

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      // `role` is owned by the admin plugin (input:false), so signup can never set it.
      phone: { type: 'string', required: false, input: true },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  plugins: [
    admin({ ac, roles, defaultRole: 'passenger', adminRoles: ['admin'] }),
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: '15m',
        // Express re-reads role/banned from DB; claims here are convenience only.
        definePayload: ({ user }) => ({ role: user.role, email: user.email, name: user.name }),
      },
    }),
    nextCookies(), // keep last
  ],
});
