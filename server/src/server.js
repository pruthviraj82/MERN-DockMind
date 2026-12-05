import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    console.error('Check MONGODB_URI, the database user password, and the Atlas Network Access list.');
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`DocuMind API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${env.PORT} is already in use`);
    } else {
      console.error(err);
    }
    process.exit(1);
  });

  // Close things cleanly when you press Ctrl+C or the host stops the app
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();