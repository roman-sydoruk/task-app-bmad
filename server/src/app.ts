import helmet from 'helmet';
import express from 'express';
import { healthRouter } from './routes/health';
import { tasksRouter } from './routes/tasks';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
app.use(express.json({ limit: '100kb' }));
app.use('/health', healthRouter);
app.use('/api/tasks', tasksRouter);
app.use(errorHandler);
