import 'dotenv/config';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { SignJWT, exportJWK, generateKeyPair, type JWK } from 'jose';
import { ObjectId, type Db } from 'mongodb';

/**
 * Integration harness. Uses the Mongo cluster from .env but a throwaway database
 * (railbondhu_test_<time>) that is dropped at the end. Must be started before the app is imported,
 * because config/env.ts reads process.env once at import time.
 */
export interface Harness {
  app: import('express').Express;
  db: Db;
  webUrl: string;
  makeUser(role: 'passenger' | 'operator' | 'admin', opts?: { banned?: boolean }): Promise<{ id: string; token: string; email: string }>;
  stopAll(): Promise<void>;
}

const DB_PREFIX = 'railbondhu_test_';

export async function startHarness(): Promise<Harness> {
  const base = process.env.MONGODB_URI;
  if (!base) throw new Error('MONGODB_URI missing from api/.env');
  const dbName = `${DB_PREFIX}${Date.now()}`;
  // Multi-host Atlas URIs are not valid WHATWG URLs, so swap the database name textually.
  const m = base.match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?([^?]*)(\?.*)?$/);
  if (!m) throw new Error('MONGODB_URI is not a recognisable mongodb:// URI');
  const testUri = `${m[1]}/${dbName}${m[3] ?? ''}`;

  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk: JWK = { ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'RS256', use: 'sig' };
  const jwks: Server = createServer((req, res) => {
    if (req.url === '/api/auth/jwks') {
      res.setHeader('Content-Type', 'application/json');
      return void res.end(JSON.stringify({ keys: [jwk] }));
    }
    res.statusCode = 404;
    res.end();
  });
  await new Promise<void>((r) => jwks.listen(0, '127.0.0.1', r));
  const webUrl = `http://127.0.0.1:${(jwks.address() as AddressInfo).port}`;

  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGODB_URI: testUri,
    WEB_URL: webUrl,
    API_URL: 'http://localhost:5000',
    SSLCOMMERZ_STORE_ID: 'teststore',
    SSLCOMMERZ_STORE_PASSWORD: 'testpass',
    SSLCOMMERZ_IS_LIVE: 'false',
  });

  const { client, connectDb, db } = await import('../src/config/db.js');
  await connectDb();
  const { app } = await import('../src/app.js');

  return {
    app,
    db,
    webUrl,
    async makeUser(role, opts = {}) {
      const _id = new ObjectId();
      const email = `${role}-${_id.toHexString().slice(-6)}@test.local`;
      await db.collection('user').insertOne({ _id, name: `Test ${role}`, email, role, banned: !!opts.banned, emailVerified: false, createdAt: new Date(), updatedAt: new Date() });
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
        .setSubject(_id.toHexString())
        .setIssuer(webUrl)
        .setAudience(webUrl)
        .setExpirationTime('10m')
        .sign(privateKey);
      return { id: _id.toHexString(), token, email };
    },
    async stopAll() {
      // Safety: never drop anything that is not our own throwaway database.
      if (db.databaseName.startsWith(DB_PREFIX)) await db.dropDatabase();
      await client.close();
      await new Promise<void>((r) => jwks.close(() => r()));
    },
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;

/** Replaces global fetch for the duration of a test; unmatched URLs go to the real fetch (e.g. JWKS). */
export function stubFetch(handler: Handler) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return (await handler(url, init)) ?? real(input, init);
  }) as typeof fetch;
  return () => { globalThis.fetch = real; };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
