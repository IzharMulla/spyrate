import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  await connectDB();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`SpyRate API running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SpyRate API:', err);
  process.exit(1);
});
