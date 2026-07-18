import cron from 'node-cron';
import { config } from '../config/env.js';

let lastDueRunAt = 0;
let dueRunInFlight = false;

async function selfPing() {
  if (!config.selfUrl) {
    console.warn('Self-ping skipped: SELF_URL / RENDER_EXTERNAL_URL not set');
    return;
  }
  try {
    const res = await fetch(`${config.selfUrl}/api/health`);
    console.log(`Self-ping ${res.status}`);
  } catch (err) {
    console.error('Self-ping failed:', err.message);
  }
}

// Auto-posts due recurring charges + sends bill reminders. The in-flight guard
// keeps the cron tick and the lazy fallback from overlapping; the real
// idempotency (no double-post) is enforced by the atomic claim in
// recurringService, not by this flag.
export async function runDueTasks() {
  if (dueRunInFlight) return;
  dueRunInFlight = true;
  try {
    // Dynamic import so the scheduler module stays free of model/service deps
    // at load time (server.js imports it before Mongo connects).
    const { runDueTasks: run } = await import('../services/recurringService.js');
    const posted = await run();
    if (posted?.length) console.log(`Auto-posted ${posted.length} recurring charge(s)`);
  } catch (err) {
    console.error('runDueTasks failed:', err.message);
  } finally {
    lastDueRunAt = Date.now();
    dueRunInFlight = false;
  }
}

// On any authenticated request, fire the due check if it hasn't run recently.
// Non-blocking; also covers local dev where cron isn't started.
export function lazyDueCheck(req, res, next) {
  if (Date.now() - lastDueRunAt > 10 * 60_000) {
    setImmediate(runDueTasks);
  }
  next();
}

export function startScheduler() {
  if (!config.isProd) {
    console.log('Scheduler disabled (not production)');
    return;
  }
  // Keep Render awake: counts as inbound HTTP traffic.
  cron.schedule('*/14 * * * *', selfPing);
  // Staggered so due-posting never coincides with the ping burst.
  cron.schedule('7,22,37,52 * * * *', runDueTasks);
  console.log('Scheduler started (self-ping every 14m, due-check every 15m)');
}
