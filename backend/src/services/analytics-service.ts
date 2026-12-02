import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import logRoutes from '../routes/logs';
import exportRoutes from '../routes/export';
import measurementRoutes from '../routes/measurements';
import nutritionRoutes from '../routes/nutrition';
import { errorHandler } from '../middleware/errorHandler';
import { subscribeToWorkoutEvents } from '../lib/kafka';
import { redisCache } from '../lib/redis';

const app = express();
const PORT = process.env.ANALYTICS_SERVICE_PORT || 5003;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '20mb' }));
app.use(cookieParser());
app.use(morgan('dev'));

// Microservice Routes
app.use('/api/logs', logRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/nutrition', nutritionRoutes);

app.get('/health', (req, res) => {
  res.json({ service: 'Analytics & Streaming Microservice', status: 'UP', port: PORT });
});

app.use(errorHandler);

// Initialize Kafka Event Consumer for Analytics Processing
export const initAnalyticsKafkaConsumer = async () => {
  await subscribeToWorkoutEvents('gfit-workout-events', 'analytics-group', async (eventData) => {
    try {
      console.log(`📊 [Analytics Kafka Consumer] Processing analytics event for user: ${eventData.userId}`);
      
      // Update Redis streak & stats cache
      const key = `user:${eventData.userId}:analytics`;
      redisCache.del(key);
    } catch (err) {
      console.error('❌ [Analytics Consumer Error]:', err);
    }
  });
};

export const startAnalyticsService = async () => {
  await initAnalyticsKafkaConsumer();
  return app.listen(PORT, () => {
    console.log(`📊 [Analytics Microservice] Running on port ${PORT}`);
  });
};
