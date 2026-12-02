import dotenv from 'dotenv';
dotenv.config();

import { prisma } from './lib/prisma';
import { initKafkaProducer } from './lib/kafka';
import { startAuthService } from './services/auth-service';
import { startWorkoutService } from './services/workout-service';
import { startAnalyticsService } from './services/analytics-service';
import { startChatService } from './services/chat-service';
import { startGateway } from './services/gateway';

async function startMicroservicesCluster() {
  try {
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
        throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be set in production.');
      }
    }

    console.log('🚀 Starting GFit Event-Driven Microservices Cluster...');

    // 1. Connect to PostgreSQL via Prisma ORM
    await prisma.$connect();
    console.log('🐘 [PostgreSQL] Connected via Prisma ORM!');

    // 2. Initialize Apache Kafka Producer asynchronously (Non-blocking fallback)
    initKafkaProducer().catch((e) => console.warn('Kafka connection background note:', e.message));

    // 3. Start Downstream Microservices
    startAuthService();
    startWorkoutService();
    startAnalyticsService();
    startChatService();

    // 4. Start Central API Gateway (Port 5000)
    startGateway();

    console.log('✨ GFit Microservices Cluster Fully Operational & Ready!');
  } catch (err: any) {
    console.error('❌ [Cluster Startup Error]:', err.message);
    process.exit(1);
  }
}

startMicroservicesCluster();
