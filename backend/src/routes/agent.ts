import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
  handleAgentStreamRequest,
  handleIngestDocument,
  handleListChunks,
  handleGetAgentHistory,
  handleClearAgentHistory,
} from '../controllers/agentController';

const router = Router();

// All agent routes require authentication
router.use(protect);

// SSE streaming agent chat
router.post('/chat', handleAgentStreamRequest);

// Persistent chat history
router.get('/history', handleGetAgentHistory);
router.delete('/history', handleClearAgentHistory);

// Document ingestion (BullMQ queue)
router.post('/ingest', handleIngestDocument);

// List stored knowledge base chunks
router.get('/chunks', handleListChunks);

export default router;
