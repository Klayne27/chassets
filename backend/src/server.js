import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config/env.js';
import { startScheduler } from './jobs/scheduler.js';
import { ensureSeeded } from './services/seedService.js';

async function connectWithRetry() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('MongoDB connected');
    await ensureSeeded();
  } catch (err) {
    console.error(`MongoDB connection failed (${err.message}) — retrying in 10s`);
    setTimeout(connectWithRetry, 10_000);
  }
}

connectWithRetry();

app.listen(config.port, () => {
  console.log(`API listening on :${config.port} (${config.isProd ? 'production' : 'dev'})`);
});

startScheduler();
