import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import config, { isAuthConfigured, isSupabaseConfigured } from './config/env.js';
import { requireAuth } from './middleware/authMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { createAuthRouter } from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import timerRoutes from './routes/timerRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import profileRoutes from './routes/profileRoutes.js';

export function createApp({ authMiddleware = requireAuth } = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl
        ? config.clientUrl.split(',').map((origin) => origin.trim())
        : '*',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  // Public health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TimeThief API',
      supabaseConfigured: isSupabaseConfigured(),
      authConfigured: isAuthConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(authMiddleware));

  // Protected API routes — ownership is scoped to the verified application user.
  app.use('/api/activities', authMiddleware, activityRoutes);
  app.use('/api/timers', authMiddleware, timerRoutes);
  app.use('/api/goals', authMiddleware, goalRoutes);
  app.use('/api/analytics', authMiddleware, analyticsRoutes);
  app.use('/api/profile', authMiddleware, profileRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
