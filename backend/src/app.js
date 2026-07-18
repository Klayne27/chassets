import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { requireAuth } from './middleware/requireAuth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { lazyDueCheck } from './jobs/scheduler.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';
import accountsRouter from './routes/accounts.js';
import categoriesRouter from './routes/categories.js';
import tagsRouter from './routes/tags.js';
import transactionsRouter from './routes/transactions.js';
import uploadsRouter from './routes/uploads.js';
import budgetsRouter from './routes/budgets.js';
import statsRouter from './routes/stats.js';
import recurringRouter from './routes/recurring.js';
import pushRouter from './routes/push.js';
import loansRouter from './routes/loans.js';

const app = express();

const allowedOrigins = [config.corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173']
  .filter(Boolean);
app.use(cors({ origin: config.isProd ? [config.corsOrigin].filter(Boolean) : allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

// Everything below requires an unlocked session.
app.use('/api', requireAuth, lazyDueCheck);
app.use('/api/me', meRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/tags', tagsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/budgets', budgetsRouter);
app.use('/api/stats', statsRouter);
app.use('/api/recurring', recurringRouter);
app.use('/api/push', pushRouter);
app.use('/api/loans', loansRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
