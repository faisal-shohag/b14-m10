import 'dotenv/config';

const trim = (u: string) => u.replace(/\/$/, '');
// Empty string in .env means "unset".
const opt = (k: string) => process.env[k] || undefined;

function required(k: string): string {
  const v = process.env[k];
  if (!v) {
    console.error(`Invalid env: ${k} is required`);
    process.exit(1);
  }
  return v;
}

function url(k: string, fallback?: string): string {
  const v = opt(k) ?? fallback ?? required(k);
  try {
    new URL(v);
  } catch {
    console.error(`Invalid env: ${k} must be a URL`);
    process.exit(1);
  }
  return trim(v);
}

const NODE_ENV = (['development', 'test', 'production'] as const).find((e) => e === process.env.NODE_ENV) ?? 'development';
const WEB_URL = url('WEB_URL');

export const env = {
  NODE_ENV,
  PORT: Number(opt('PORT') ?? 5000),
  // Public base URL of this API (gateway redirects land here).
  API_URL: url('API_URL', 'http://localhost:5000'),
  // Web app origin. Also the Better Auth baseURL, hence the JWT issuer/audience.
  WEB_URL,
  TRUSTED_ORIGINS: opt('TRUSTED_ORIGINS') ?? '',
  MONGODB_URI: required('MONGODB_URI'),
  // Payments: optional so non-payment work runs without keys; booking returns 503 if missing.
  SSLCOMMERZ_STORE_ID: opt('SSLCOMMERZ_STORE_ID'),
  SSLCOMMERZ_STORE_PASSWORD: opt('SSLCOMMERZ_STORE_PASSWORD'),
  SSLCOMMERZ_IS_LIVE: process.env.SSLCOMMERZ_IS_LIVE === 'true',
  AUTH_ISSUER: WEB_URL,
  AUTH_JWKS_URL: `${WEB_URL}/api/auth/jwks`,
  GEMINI_API_KEY: opt('GEMINI_API_KEY'),
  GEMINI_MODEL: opt('GEMINI_MODEL') || 'gemini-3.1-flash-lite',
};
