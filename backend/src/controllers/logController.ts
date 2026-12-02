import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { publishWorkoutEvent } from '../lib/kafka';
import { broadcastRealtimeEvent } from '../lib/websocket';

// POST /api/logs/workout
export const logWorkout = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { workoutId, durationMinutes, caloriesBurned, notes, workoutDate, workoutName, muscleGroup } = req.body;

    // Check if workoutId is a valid DB record in Workout table
    let validWorkoutId: string | null = null;
    if (workoutId && typeof workoutId === 'string' && workoutId.length > 20) {
      const existing = await prisma.workout.findUnique({ where: { id: workoutId } });
      if (existing) validWorkoutId = existing.id;
    }

    let formattedNotes = notes || (workoutName ? `Completed: ${workoutName} (${muscleGroup || 'Full Body'})` : '');
    if (notes && muscleGroup && !notes.includes('[Muscle:') && !notes.includes(`(${muscleGroup})`)) {
      formattedNotes = `${notes} [Muscle: ${muscleGroup}]`;
    }

    const log = await prisma.workoutLog.create({
      data: {
        userId,
        workoutId: validWorkoutId,
        durationMinutes: Number(durationMinutes) || 30,
        caloriesBurned: caloriesBurned ? Number(caloriesBurned) : 200,
        notes: formattedNotes,
        workoutDate: workoutDate ? new Date(workoutDate) : new Date(),
      },
    });

    const eventPayload = {
      userId,
      logId: log.id,
      workoutId: log.workoutId,
      workoutName: workoutName || 'Workout Session',
      muscleGroup: muscleGroup || 'Full Body',
      durationMinutes: log.durationMinutes,
      caloriesBurned: log.caloriesBurned,
      timestamp: log.workoutDate.getTime(),
    };

    // ⚡ Produce Event to Apache Kafka & Broadcast to WebSockets
    publishWorkoutEvent('gfit-workout-events', eventPayload).catch(() => {});
    broadcastRealtimeEvent('WORKOUT_NOTIFICATION', eventPayload);

    res.status(201).json({ success: true, log });
  } catch (err) {
    next(err);
  }
};

// GET /api/logs/workout
export const getWorkoutLogs = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const limit = Number(req.query.limit) || 50;

    const logs = await prisma.workoutLog.findMany({
      where: { userId },
      take: limit,
      orderBy: { workoutDate: 'desc' },
      include: { workout: true },
    });

    res.json({
      success: true,
      count: logs.length,
      logs: logs.map((l) => {
        let extractedName = l.workout?.title;
        let extractedMuscle = l.workout?.category;

        if (l.notes) {
          const muscleTagMatch = l.notes.match(/\[Muscle:\s*([^\]]+)\]/i);
          if (muscleTagMatch && !extractedMuscle) {
            extractedMuscle = muscleTagMatch[1].trim();
          }

          if (!extractedName) {
            if (l.notes.includes('Completed Live Training Module:')) {
              const parts = l.notes.replace('Completed Live Training Module:', '').trim().split('(');
              extractedName = parts[0].trim();
            } else if (l.notes.includes('Completed:')) {
              const parts = l.notes.replace('Completed:', '').trim().split('(');
              extractedName = parts[0].trim();
              if (!extractedMuscle && parts[1]) extractedMuscle = parts[1].replace(')', '').trim();
            } else {
              extractedName = l.notes.replace(/\[Muscle:[^\]]+\]/i, '').trim().slice(0, 30);
            }
          }
        }

        return {
          ...l,
          date: l.workoutDate,
          workoutName: extractedName || 'Workout Session',
          muscleGroup: extractedMuscle || 'Full Body',
        };
      }),
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/logs/workout/:id
export const deleteWorkoutLog = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const log = await prisma.workoutLog.findUnique({ where: { id } });
    if (!log) throw new AppError('Workout log not found.', 404);
    if (log.userId !== req.user.id) throw new AppError('Unauthorized.', 403);

    await prisma.workoutLog.delete({ where: { id } });
    res.json({ success: true, message: 'Log deleted.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/logs/weight
export const logWeight = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { weight, notes, date } = req.body;

    if (!weight) throw new AppError('Weight is required.', 400);

    const weightLog = await prisma.weightLog.create({
      data: {
        userId,
        weight: Number(weight),
        notes: notes || '',
        logDate: date ? new Date(date) : new Date(),
      },
    });

    res.status(201).json({ success: true, weightLog });
  } catch (err) {
    next(err);
  }
};

// GET /api/logs/weight
export const getWeightLogs = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const logs = await prisma.weightLog.findMany({
      where: { userId },
      orderBy: { logDate: 'desc' },
    });

    res.json({ success: true, count: logs.length, logs });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/logs/weight/:id
export const deleteWeightLog = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const log = await prisma.weightLog.findUnique({ where: { id } });
    if (!log) throw new AppError('Weight log not found.', 404);
    if (log.userId !== req.user.id) throw new AppError('Unauthorized.', 403);

    await prisma.weightLog.delete({ where: { id } });
    res.json({ success: true, message: 'Weight log deleted.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/logs/analytics
export const getAnalytics = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;

    const workoutLogs = await prisma.workoutLog.findMany({
      where: { userId },
      orderBy: { workoutDate: 'asc' },
    });

    const weightLogs = await prisma.weightLog.findMany({
      where: { userId },
      orderBy: { logDate: 'asc' },
    });

    // Group weekly activity — use ISO week (Mon-based) for correctness
    const weeklyMap: Record<string, { count: number; weekStart: string }> = {};
    workoutLogs.forEach((l) => {
      const d = new Date(l.workoutDate);
      // Get Monday of that week
      const day = d.getDay(); // 0=Sun
      const monday = new Date(d);
      monday.setDate(d.getDate() - ((day + 6) % 7));
      monday.setHours(0, 0, 0, 0);
      const key = monday.toISOString().split('T')[0]; // e.g. "2026-10-21"
      if (!weeklyMap[key]) weeklyMap[key] = { count: 0, weekStart: key };
      weeklyMap[key].count++;
    });

    const weeklyActivity = Object.entries(weeklyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, val]) => {
        const d = new Date(key);
        return {
          _id: { year: d.getFullYear(), week: key },
          weekStart: key,
          count: val.count,
        };
      });

    res.json({
      success: true,
      analytics: {
        totalWorkouts: workoutLogs.length,
        totalTimeMinutes: workoutLogs.reduce((sum, l) => sum + l.durationMinutes, 0),
        totalCalories: workoutLogs.reduce((sum, l) => sum + (l.caloriesBurned || 0), 0),
        weightTrend: weightLogs,
        weeklyActivity,
      },
    });
  } catch (err) {
    next(err);
  }
};
