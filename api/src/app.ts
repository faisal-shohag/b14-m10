import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { routes } from './routes/index.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import { requestContext } from './middlewares/requestContext.js';
import { sanitizeInput } from './middlewares/sanitize.js';

export const app = express();

// Behind Render/Railway/Nginx the client IP is in X-Forwarded-For; without this every user shares one rate-limit bucket.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.disable('x-powered-by');

const origins = [env.WEB_URL, ...env.TRUSTED_ORIGINS.split(',').filter(Boolean)]; // CORS: frontend only
app.use(requestContext);
app.use(helmet());
app.use(cors({ origin: origins, exposedHeaders: ['X-Request-Id'] }));
app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' })); // SSLCommerz callbacks are form posts
app.use(sanitizeInput);
app.use('/api/v1', routes);
app.use(notFound);
app.use(errorHandler);
