// src/app.js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { config } from './core/config/env.js';
import { logger } from './core/config/logger.js';
import { errorHandler } from './core/middleware/error-handler.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import { rateLimiter } from './core/middleware/rate-limit.middleware.js';
const app = express();
// ============================================================
// 🛡 SECURITY & PERFORMANCE
// ============================================================
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: config.CORS_ORIGIN,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ============================================================
// 📜 LOGGING
// ============================================================
if (config.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    })
  );
}

// ============================================================
// 🚦 RATE LIMITING (Global)
// ============================================================
app.use(rateLimiter('health'));
// ============================================================
// 🩺 HEALTH CHECK
// ============================================================
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ============================================================
// 📦 ROUTES
// ============================================================
app.use('/api/auth', authRoutes);
// app.use('/api/users', userRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'E-commerce API v1.0',
    documentation: '/api/docs',
    healthCheck: '/health',
  });
});

// ============================================================
// ❌ 404 + ERROR HANDLER
// ============================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
  });
});



app.use(errorHandler);

export default app;

