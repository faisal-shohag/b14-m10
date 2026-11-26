import { env } from './config/env.js';
import { app } from './app.js';
import { connectDb } from './config/db.js';

await connectDb();
app.listen(env.PORT, () => console.log(`API on :${env.PORT}`));
