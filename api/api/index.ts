// Vercel serverless entry: every request is rewritten here (see vercel.json).
import type { IncomingMessage, ServerResponse } from 'node:http';
import { connectDb } from '../src/config/db.js';
import { app } from '../src/app.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await connectDb();
  return app(req, res);
}
