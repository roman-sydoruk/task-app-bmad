import { Router } from 'express';
import { getDb } from '../db/connection';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  try {
    getDb().prepare('SELECT 1').get();
    res.json({ status: 'ok', db: 'ok' });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(503).json({ status: 'error', db: 'error' });
  }
});
