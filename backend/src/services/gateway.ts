import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  .flatMap((origin) =>
    /^https?:\/\//i.test(origin)
      ? [origin]
      : [`https://${origin}`, `http://${origin}`]
  );

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(morgan('dev'));

// Rate Limiting (skip Stripe webhooks)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.originalUrl.startsWith('/api/stripe/webhook'),
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Microservices Host Configurations
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://127.0.0.1:5001';
const WORKOUT_SERVICE_URL = process.env.WORKOUT_SERVICE_URL || 'http://127.0.0.1:5002';
const ANALYTICS_SERVICE_URL = process.env.ANALYTICS_SERVICE_URL || 'http://127.0.0.1:5003';
const CHAT_SERVICE_URL = process.env.CHAT_SERVICE_URL || 'http://127.0.0.1:5004';

// API Gateway Proxy Route Handlers (preserves full URL path)
app.use(createProxyMiddleware({ target: AUTH_SERVICE_URL, changeOrigin: true, pathFilter: ['/api/auth', '/api/users'] }));
app.use(createProxyMiddleware({ target: WORKOUT_SERVICE_URL, changeOrigin: true, pathFilter: ['/api/workouts', '/api/exercises'] }));
app.use(createProxyMiddleware({ target: ANALYTICS_SERVICE_URL, changeOrigin: true, pathFilter: ['/api/logs', '/api/export', '/api/measurements', '/api/nutrition'] }));
app.use(createProxyMiddleware({ target: CHAT_SERVICE_URL, changeOrigin: true, pathFilter: ['/api/chat', '/api/stripe', '/api/agent', '/api/trainers'] }));

// WebSocket Gateway Proxy
const wsProxy = createProxyMiddleware({ target: CHAT_SERVICE_URL, ws: true, changeOrigin: true });
app.use('/ws', wsProxy);

server.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/ws')) {
    (wsProxy as any).upgrade(req, socket, head);
  }
});

// Gateway Health Check
app.get('/health', (req, res) => {
  res.json({
    gateway: 'GFit API Gateway',
    status: 'HEALTHY',
    microservices: {
      auth: AUTH_SERVICE_URL,
      workout: WORKOUT_SERVICE_URL,
      analytics: ANALYTICS_SERVICE_URL,
      chat: CHAT_SERVICE_URL,
    },
  });
});

export const startGateway = () => {
  return server.listen(PORT, () => {
    console.log(`🚀 [API Gateway] Running on port ${PORT}`);
  });
};
