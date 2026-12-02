import { Router, Request, Response } from 'express';
import { protect } from '../middleware/auth';
import { streamCsvToResponse, WorkoutStreamData } from '../utils/streamExporter';
import { prisma } from '../lib/prisma';

const router = Router();

/**
 * @route GET /api/export/workouts/csv
 * @desc Stream workout history from PostgreSQL as CSV using Node.js Streams & Buffers (Track 1 & 2)
 * @access Private
 */
router.get('/workouts/csv', protect, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    
    // Fetch user logs from PostgreSQL via Prisma
    const logs = await prisma.workoutLog.findMany({
      where: { userId },
      orderBy: { workoutDate: 'desc' },
    });

    const streamData: WorkoutStreamData[] = logs.map((log) => ({
      id: log.id,
      workoutDate: log.workoutDate,
      durationMinutes: log.durationMinutes || 0,
      caloriesBurned: log.caloriesBurned || 0,
      notes: log.notes || '',
    }));

    await streamCsvToResponse(streamData, res, `gfit_workouts_${userId}.csv`);
  } catch (error) {
    console.error('Export CSV error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to export workout data' });
    }
  }
});

export default router;
