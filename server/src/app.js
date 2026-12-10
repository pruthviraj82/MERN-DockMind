import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { dbState } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import documentsRoutes from './routes/documents.routes.js';
import searchRoutes from './routes/search.routes.js';
import chatRoutes from './routes/chat.routes.js';
import conversationsRoutes from './routes/conversations.routes.js';
import { apiLimiter } from './middleware/rateLimit.js';

const app = express();
app.disable('x-powered-by'); // Express sends this header by default; no reason to advertise it

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    database: dbState(),
    environment: env.NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});
app.get('/boom', async () => { throw new Error('test error'); });
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;