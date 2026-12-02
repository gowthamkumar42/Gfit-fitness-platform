import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const diffMap: Record<string, 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};

function formatWorkout(w: any) {
  return {
    ...w,
    name: w.title,
    muscleGroup: w.category,
    exercises: (w.exercises || []).map((we: any) => ({
      id: we.id,
      exerciseId: we.exerciseId,
      name: we.exercise?.name || 'Exercise',
      muscleGroup: we.exercise?.muscleGroup || w.category,
      equipment: we.exercise?.equipment || 'Custom',
      sets: we.sets,
      reps: String(we.reps),
      restSeconds: we.restSeconds,
      orderIndex: we.orderIndex,
    })),
  };
}

async function resolveWorkoutExercises(exercises: any[], fallbackCategory: string, userId: string) {
  if (!Array.isArray(exercises) || exercises.length === 0) return [];

  const resolved: {
    exerciseId: string;
    sets: number;
    reps: number;
    restSeconds: number;
    orderIndex: number;
  }[] = [];

  for (let i = 0; i < exercises.length; i++) {
    const item = exercises[i];
    let exerciseId: string | undefined;

    if (item.exerciseId && typeof item.exerciseId === 'string') {
      const byId = await prisma.exercise.findUnique({ where: { id: item.exerciseId } });
      if (byId) exerciseId = byId.id;
    }

    if (!exerciseId && item.name) {
      const byName = await prisma.exercise.findFirst({
        where: { name: { equals: String(item.name), mode: 'insensitive' } },
      });
      if (byName) {
        exerciseId = byName.id;
      } else {
        const created = await prisma.exercise.create({
          data: {
            name: String(item.name),
            category: fallbackCategory,
            muscleGroup: item.muscleGroup || fallbackCategory,
            equipment: item.equipment || 'Custom',
            isCustom: true,
            createdBy: userId,
          },
        });
        exerciseId = created.id;
      }
    }

    if (exerciseId) {
      resolved.push({
        exerciseId,
        sets: Math.max(1, Number(item.sets) || 3),
        reps: Math.max(1, parseInt(String(item.reps), 10) || 10),
        restSeconds: Math.max(0, Number(item.restSeconds) || 60),
        orderIndex: i,
      });
    }
  }

  return resolved;
}

// GET /api/workouts
export const getWorkouts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category, difficulty } = req.query;

    const where: any = { isTemplate: true };
    if (category) {
      where.category = { contains: String(category), mode: 'insensitive' };
    }
    if (difficulty) {
      where.difficulty = String(difficulty).toUpperCase();
    }

    const workouts = await prisma.workout.findMany({
      where,
      include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      count: workouts.length,
      workouts: workouts.map(formatWorkout),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/workouts/my
export const getMyWorkouts = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const workouts = await prisma.workout.findMany({
      where: { createdById: userId },
      include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      count: workouts.length,
      workouts: workouts.map(formatWorkout),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/workouts/plan
export const getWorkoutPlan = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { fitnessProfile: true },
    });

    const goal = user?.fitnessProfile?.goal || 'MAINTAIN_FITNESS';

    const workouts = await prisma.workout.findMany({
      take: 6,
      include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      plan: {
        goal,
        weeklyWorkouts: workouts.map(formatWorkout),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/workouts/:id
export const getWorkout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const workoutId = String(req.params.id);
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId },
      include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
    });

    if (!workout) throw new AppError('Workout not found.', 404);

    res.json({
      success: true,
      workout: formatWorkout(workout),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/workouts
export const createWorkout = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, name, description, category, muscleGroup, difficulty, durationMinutes, exercises } = req.body;

    const workoutTitle = String(title || name || 'Custom Workout');
    const workoutCategory = category || muscleGroup || 'Full Body';
    const resolvedExercises = await resolveWorkoutExercises(exercises, workoutCategory, req.user.id);

    const workout = await prisma.workout.create({
      data: {
        title: workoutTitle,
        description: description || '',
        category: workoutCategory,
        difficulty: diffMap[(difficulty || 'beginner').toLowerCase()] || 'BEGINNER',
        durationMinutes: Number(durationMinutes) || 30,
        isTemplate: false,
        createdById: req.user.id,
        ...(resolvedExercises.length > 0 && {
          exercises: { create: resolvedExercises },
        }),
      },
      include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
    });

    res.status(201).json({
      success: true,
      workout: formatWorkout(workout),
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/workouts/:id
export const updateWorkout = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { title, name, description, category, muscleGroup, difficulty, durationMinutes, exercises } = req.body;

    const existing = await prisma.workout.findUnique({ where: { id } });
    if (!existing) throw new AppError('Workout not found.', 404);
    if (existing.createdById && existing.createdById !== req.user.id) {
      throw new AppError('Unauthorized to update this workout.', 403);
    }

    const workoutCategory = category || muscleGroup || existing.category;
    const resolvedExercises = Array.isArray(exercises)
      ? await resolveWorkoutExercises(exercises, workoutCategory, req.user.id)
      : null;

    const workout = await prisma.$transaction(async (tx) => {
      if (resolvedExercises !== null) {
        await tx.workoutExercise.deleteMany({ where: { workoutId: id } });
      }
      return tx.workout.update({
        where: { id },
        data: {
          ...(title || name ? { title: String(title || name) } : {}),
          ...(description !== undefined && { description }),
          ...(category || muscleGroup ? { category: workoutCategory } : {}),
          ...(difficulty && { difficulty: diffMap[difficulty.toLowerCase()] || 'BEGINNER' }),
          ...(durationMinutes !== undefined && { durationMinutes: Number(durationMinutes) }),
          ...(resolvedExercises !== null && resolvedExercises.length > 0 && {
            exercises: { create: resolvedExercises },
          }),
        },
        include: { exercises: { include: { exercise: true }, orderBy: { orderIndex: 'asc' } } },
      });
    });

    res.json({
      success: true,
      workout: formatWorkout(workout),
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/workouts/:id
export const deleteWorkout = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.workout.findUnique({ where: { id } });
    if (!existing) throw new AppError('Workout not found.', 404);
    if (existing.createdById && existing.createdById !== req.user.id) {
      throw new AppError('Unauthorized to delete this workout.', 403);
    }

    await prisma.workout.delete({ where: { id } });
    res.json({ success: true, message: 'Workout deleted.' });
  } catch (err) {
    next(err);
  }
};
