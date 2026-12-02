import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import workoutRoutes from '../routes/workouts';
import exerciseRoutes from '../routes/exercises';
import { errorHandler } from '../middleware/errorHandler';

const app = express();
const PORT = process.env.WORKOUT_SERVICE_PORT || 5002;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Microservice Routes
app.use('/api/workouts', workoutRoutes);
app.use('/api/exercises', exerciseRoutes);

app.get('/health', (req, res) => {
  res.json({ service: 'Workout & Exercise Microservice', status: 'UP', port: PORT });
});

app.use(errorHandler);

export const startWorkoutService = () => {
  return app.listen(PORT, () => {
    console.log(`🏋️ [Workout Microservice] Running on port ${PORT}`);
  });
};
