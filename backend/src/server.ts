import { validateEnvOrExit } from './config/env';

async function startMicroservicesCluster() {
  // Validate environment before importing services that initialize sockets, queues, or clients
  validateEnvOrExit();

  try {
    const [
      { prisma },
      { initKafkaProducer },
      { startAuthService },
      { startWorkoutService },
      { startAnalyticsService },
      { startChatService },
      { startGateway },
    ] = await Promise.all([
      import('./lib/prisma'),
      import('./lib/kafka'),
      import('./services/auth-service'),
      import('./services/workout-service'),
      import('./services/analytics-service'),
      import('./services/chat-service'),
      import('./services/gateway'),
    ]);

    console.log('🚀 Starting GFit Event-Driven Microservices Cluster...');

    // 1. Connect to PostgreSQL via Prisma ORM
    await prisma.$connect();
    console.log('🐘 [PostgreSQL] Connected via Prisma ORM!');

    // 2. Initialize Apache Kafka Producer asynchronously (Non-blocking fallback)
    initKafkaProducer().catch((e) => console.warn('Kafka connection background note:', e.message));

    // 3. Start Downstream Microservices
    startAuthService();
    startWorkoutService();
    startAnalyticsService().catch((e) =>
      console.warn('Analytics service background note:', e.message)
    );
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
