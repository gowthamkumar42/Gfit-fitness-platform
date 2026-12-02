import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

// GET /api/exercises
export const getExercises = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { muscleGroup, category } = req.query;

    const where: any = {};
    if (muscleGroup) {
      where.muscleGroup = { contains: String(muscleGroup), mode: 'insensitive' };
    }
    if (category) {
      where.category = { contains: String(category), mode: 'insensitive' };
    }

    const exercises = await prisma.exercise.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    const formattedExercises = exercises.map((ex) => ({
      ...ex,
      _id: ex.id,
      movementType: ex.category || 'Compound',
      difficulty:
        ex.difficulty === 'BEGINNER'
          ? 'Beginner'
          : ex.difficulty === 'INTERMEDIATE'
          ? 'Intermediate'
          : 'Advanced',
    }));

    res.json({
      success: true,
      count: formattedExercises.length,
      exercises: formattedExercises,
    });
  } catch (err) {
    next(err);
  }
};
