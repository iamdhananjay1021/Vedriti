import http from 'http';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { startMaintenance } from './services/maintenanceService.js';
import { startBroadcastWorker } from './services/broadcastService.js';
import { startKeepAlive } from './services/keepAliveService.js';
import { startFollowUpWorker } from './services/followUpService.js';

const start = async () => {
  try {
    await connectDatabase();
  } catch (error) {
    console.error('[MongoDB] Could not connect:', error.message);
    process.exit(1);
  }

  const server = http.createServer(createApp());
  server.listen(config.port, () => {
    console.log(`[VedRit API] Listening on port ${config.port} (${config.nodeEnv})`);
  });

  const workersOff = process.env.DISABLE_WORKERS === '1';
  const maintenance = workersOff ? setInterval(() => undefined, 3600000) : startMaintenance();
  const broadcastWorker = workersOff ? setInterval(() => undefined, 3600000) : startBroadcastWorker();
  const keepAlive = workersOff ? null : startKeepAlive();
  const followUps = workersOff ? null : startFollowUpWorker();
  if (workersOff) console.log('[VedRit API] Background workers are disabled (DISABLE_WORKERS=1)');

  const shutdown = (signal) => {
    console.log(`[VedRit API] ${signal} received, shutting down`);
    clearInterval(maintenance);
    clearInterval(broadcastWorker);
    if (followUps) clearInterval(followUps);
    if (keepAlive) clearInterval(keepAlive);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => console.error('[Unhandled Rejection]', reason));
};

start();
