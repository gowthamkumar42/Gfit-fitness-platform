import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

function sanitizeUser(user: any) {
  const { password, refreshToken, ...safeUser } = user;
  return {
    ...safeUser,
    role: safeUser.role?.toLowerCase?.() ?? 'user',
    onboardingComplete: !!safeUser.fitnessProfile,
  };
}

// GET /api/users/profile (PostgreSQL via Prisma)
export const getProfile = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id;
    const user = await (prisma as any).user.findUnique({
      where: { id: userId },
      include: { fitnessProfile: true, trainerProfile: true },
    });
    if (!user) throw new AppError('User not found.', 404);
    
    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/profile (PostgreSQL via Prisma)
export const updateProfile = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { name, avatar } = req.body;

    const user = await (prisma as any).user.update({
      where: { id: userId },
      data: {
        ...(name !== undefined && { name }),
        ...(avatar !== undefined && { avatar }),
      },
      include: { fitnessProfile: true, trainerProfile: true },
    });

    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/fitness-profile (PostgreSQL via Prisma)
export const updateFitnessProfile = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id;
    const {
      age, gender, height, weight, goal,
      activityLevel, targetWeight
    } = req.body;

    const genderMap: Record<string, 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY'> = {
      male: 'MALE',
      female: 'FEMALE',
      other: 'OTHER',
      prefer_not_to_say: 'PREFER_NOT_TO_SAY',
    };

    const activityMap: Record<string, 'SEDENTARY' | 'LIGHTLY_ACTIVE' | 'MODERATELY_ACTIVE' | 'VERY_ACTIVE' | 'EXTRA_ACTIVE'> = {
      sedentary: 'SEDENTARY',
      lightly_active: 'LIGHTLY_ACTIVE',
      moderately_active: 'MODERATELY_ACTIVE',
      very_active: 'VERY_ACTIVE',
      super_active: 'EXTRA_ACTIVE',
      extra_active: 'EXTRA_ACTIVE',
    };

    const goalMap: Record<string, 'LOSE_WEIGHT' | 'BUILD_MUSCLE' | 'MAINTAIN_FITNESS' | 'INCREASE_STAMINA'> = {
      weight_loss: 'LOSE_WEIGHT',
      lose_weight: 'LOSE_WEIGHT',
      weight_gain: 'BUILD_MUSCLE',
      muscle_building: 'BUILD_MUSCLE',
      build_muscle: 'BUILD_MUSCLE',
      maintenance: 'MAINTAIN_FITNESS',
      maintain_fitness: 'MAINTAIN_FITNESS',
      endurance: 'INCREASE_STAMINA',
      increase_stamina: 'INCREASE_STAMINA',
    };

    const fitnessProfile = await prisma.fitnessProfile.upsert({
      where: { userId },
      update: {
        ...(age !== undefined && { age: Number(age) }),
        ...(gender && { gender: genderMap[gender.toLowerCase()] || 'MALE' }),
        ...(height !== undefined && { height: Number(height) }),
        ...(weight !== undefined && { weight: Number(weight) }),
        ...(targetWeight !== undefined && { targetWeight: Number(targetWeight) }),
        ...(goal && { goal: goalMap[goal.toLowerCase()] || 'MAINTAIN_FITNESS' }),
        ...(activityLevel && { activityLevel: activityMap[activityLevel.toLowerCase()] || 'MODERATELY_ACTIVE' }),
      },
      create: {
        userId,
        age: age ? Number(age) : null,
        gender: gender ? (genderMap[gender.toLowerCase()] || 'MALE') : 'MALE',
        height: height ? Number(height) : null,
        weight: weight ? Number(weight) : null,
        targetWeight: targetWeight ? Number(targetWeight) : null,
        goal: goal ? (goalMap[goal.toLowerCase()] || 'MAINTAIN_FITNESS') : 'MAINTAIN_FITNESS',
        activityLevel: activityLevel ? (activityMap[activityLevel.toLowerCase()] || 'MODERATELY_ACTIVE') : 'MODERATELY_ACTIVE',
      },
    });

    const user = await (prisma as any).user.findUnique({
      where: { id: userId },
      include: { fitnessProfile: true, trainerProfile: true },
    });
    if (!user) throw new AppError('User not found.', 404);

    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/stats (PostgreSQL via Prisma)
export const getUserStats = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id;

    const [totalWorkouts, latestWeight, weekWorkouts] = await Promise.all([
      prisma.workoutLog.count({ where: { userId } }),
      prisma.weightLog.findFirst({ where: { userId }, orderBy: { logDate: 'desc' } }),
      prisma.workoutLog.count({
        where: {
          userId,
          workoutDate: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    const streak = await calculateStreak(userId);

    res.json({
      success: true,
      stats: {
        totalWorkouts,
        currentWeight: latestWeight?.weight || req.user?.fitnessProfile?.weight || null,
        workoutsThisWeek: weekWorkouts,
        streak,
      },
    });
  } catch (err) {
    next(err);
  }
};

async function calculateStreak(userId: string): Promise<number> {
  const logs = await prisma.workoutLog.findMany({
    where: { userId },
    orderBy: { workoutDate: 'desc' },
    select: { workoutDate: true },
  });

  if (!logs.length) return 0;

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  const logDates = new Set(
    logs.map((l) => {
      const d = new Date(l.workoutDate);
      d.setHours(0, 0, 0, 0);
      return d.toDateString();
    })
  );

  while (logDates.has(currentDate.toDateString())) {
    streak++;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}
