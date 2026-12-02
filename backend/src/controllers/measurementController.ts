import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

// POST /api/measurements
export const addMeasurement = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { chest, waist, hips, biceps, thighs, calves, shoulders, neck, notes, date } = req.body;

    const toOptionalPositive = (val: any, field: string): number | null => {
      if (val === undefined || val === null || val === '') return null;
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) {
        throw new AppError(`${field} must be a valid positive number.`, 400);
      }
      return n;
    };

    const measurement = await prisma.bodyMeasurement.create({
      data: {
        userId,
        chest: toOptionalPositive(chest, 'Chest'),
        waist: toOptionalPositive(waist, 'Waist'),
        hips: toOptionalPositive(hips, 'Hips'),
        biceps: toOptionalPositive(biceps, 'Biceps'),
        thighs: toOptionalPositive(thighs, 'Thighs'),
        calves: toOptionalPositive(calves, 'Calves'),
        shoulders: toOptionalPositive(shoulders, 'Shoulders'),
        neck: toOptionalPositive(neck, 'Neck'),
        notes: notes || '',
        date: date ? new Date(date) : new Date(),
      },
    });

    res.status(201).json({ success: true, measurement });
  } catch (err) {
    next(err);
  }
};

// GET /api/measurements
export const getMeasurements = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const measurements = await prisma.bodyMeasurement.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
    });
    res.json({ success: true, count: measurements.length, measurements });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/measurements/:id
export const deleteMeasurement = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const m = await prisma.bodyMeasurement.findUnique({ where: { id } });
    if (!m) throw new AppError('Measurement not found.', 404);
    if (m.userId !== req.user.id) throw new AppError('Unauthorized.', 403);
    await prisma.bodyMeasurement.delete({ where: { id } });
    res.json({ success: true, message: 'Measurement deleted.' });
  } catch (err) {
    next(err);
  }
};
