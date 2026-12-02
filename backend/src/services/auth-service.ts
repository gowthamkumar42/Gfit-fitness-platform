import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import authRoutes from '../routes/auth';
import userRoutes from '../routes/users';
import { errorHandler } from '../middleware/errorHandler';

const app = express();
const PORT = process.env.AUTH_SERVICE_PORT || 5001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Microservice Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

app.get('/health', (req, res) => {
  res.json({ service: 'Auth Microservice', status: 'UP', port: PORT });
});

app.use(errorHandler);

export const startAuthService = () => {
  return app.listen(PORT, () => {
    console.log(`🔐 [Auth Microservice] Running on port ${PORT}`);
  });
};
