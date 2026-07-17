import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { ensureSeeded } from '../services/seedService.js';

const run = async () => {
  await mongoose.connect(config.mongoUri);
  await ensureSeeded();
  await mongoose.disconnect();
  console.log('Seed complete');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
