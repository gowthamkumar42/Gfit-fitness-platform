import express from 'express';
import http from 'http';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import chatRoutes from '../routes/chat';
import stripeRoutes from '../routes/stripe';
import agentRoutes from '../routes/agent';
import trainerRoutes from '../routes/trainers';
import { errorHandler } from '../middleware/errorHandler';
import { initWebSocketServer } from '../lib/websocket';

const app = express();
const server = http.createServer(app);
const PORT = process.env.CHAT_SERVICE_PORT || 5004;

app.use(cors({ origin: true, credentials: true }));
// Stripe webhook requires raw Buffer body for signature verification
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Microservice Routes
app.use('/api/chat', chatRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/trainers', trainerRoutes);

app.get('/health', (req, res) => {
  res.json({ service: 'AI Coach & WebSockets Microservice', status: 'UP', port: PORT });
});

app.use(errorHandler);

let wsInitialized = false;

export const startChatService = () => {
  if (!wsInitialized) {
    // Initialize WebSocket Server only when starting the service
    initWebSocketServer(server);
    wsInitialized = true;
  }

  return server.listen(PORT, () => {
    console.log(`🤖 [AI Coach & WebSockets Microservice] Running on port ${PORT}`);
  });
};
