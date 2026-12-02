import { Kafka, Producer, Consumer, logLevel } from 'kafkajs';
import EventEmitter from 'events';

// In-Memory fallback Event Emitter when Kafka broker is offline
class LocalEventBus extends EventEmitter {}
export const localEventBus = new LocalEventBus();

const kafkaHost = process.env.KAFKA_BROKERS || 'localhost:9092';

const kafka = new Kafka({
  clientId: 'gfit-app',
  brokers: [kafkaHost],
  logLevel: logLevel.WARN,
  retry: {
    initialRetryTime: 100,
    retries: 1,
  },
});

let producer: Producer | null = null;
let consumer: Consumer | null = null;
let isKafkaConnected = false;

// Initialize Kafka Producer
export const initKafkaProducer = async (): Promise<Producer | null> => {
  try {
    producer = kafka.producer();
    await producer.connect();
    isKafkaConnected = true;
    console.log('⚡ [Kafka] Producer connected successfully to', kafkaHost);
    return producer;
  } catch (err) {
    console.warn('⚠️ [Kafka] Could not connect to Kafka Broker (fallback to Local Event Bus):', (err as Error).message);
    isKafkaConnected = false;
    return null;
  }
};

// Publish Workout Event to Kafka (with Local Event Bus Fallback)
export const publishWorkoutEvent = async (topic: string, eventData: any): Promise<void> => {
  const payload = JSON.stringify(eventData);

  if (isKafkaConnected && producer) {
    try {
      await producer.send({
        topic,
        messages: [{ value: payload, timestamp: Date.now().toString() }],
      });
      console.log(`📤 [Kafka Producer] Published event to topic '${topic}':`, eventData.workoutName || eventData.workoutId);
      return;
    } catch (err) {
      console.error('❌ [Kafka Producer] Error sending message to Kafka, falling back to local bus:', err);
    }
  }

  // Fallback to local Event Emitter
  localEventBus.emit(topic, eventData);
  console.log(`📡 [Local Event Bus Fallback] Dispatched event to '${topic}':`, eventData.workoutName || eventData.workoutId);
};

// Subscribe to Kafka Events (with Local Event Bus Fallback)
export const subscribeToWorkoutEvents = async (
  topic: string,
  groupId: string,
  onMessage: (data: any) => Promise<void> | void
): Promise<void> => {
  try {
    const kafkaConsumer = kafka.consumer({ groupId });
    await kafkaConsumer.connect();
    await kafkaConsumer.subscribe({ topic, fromBeginning: true });

    await kafkaConsumer.run({
      eachMessage: async ({ message }) => {
        if (message.value) {
          const data = JSON.parse(message.value.toString());
          console.log(`📥 [Kafka Consumer - ${groupId}] Received event from '${topic}':`, data.workoutName || data.workoutId);
          await onMessage(data);
        }
      },
    });
    console.log(`📥 [Kafka Consumer - ${groupId}] Subscribed to topic '${topic}'`);
  } catch (err) {
    console.warn(`⚠️ [Kafka Consumer - ${groupId}] Failed to connect to Kafka. Subscribing to Local Event Bus fallback.`);
    localEventBus.on(topic, async (data) => {
      console.log(`📥 [Local Consumer - ${groupId}] Handled local event '${topic}':`, data.workoutName || data.workoutId);
      await onMessage(data);
    });
  }
};
