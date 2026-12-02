import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { broadcastRealtimeEvent } from '../lib/websocket';

const prismaAny = prisma as any;

// GET /api/trainers — List all DB trainers + current user's active hired trainer
export const getTrainers = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;

    const trainers = await prismaAny.user.findMany({
      where: { role: 'TRAINER', trainerProfile: { isNot: null } },
      select: {
        id: true,
        name: true,
        email: true,
        trainerProfile: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const activeBooking = await prismaAny.trainerClient.findFirst({
      where: { clientId: userId, status: 'active' },
      include: {
        trainer: {
          select: {
            id: true,
            name: true,
            email: true,
            trainerProfile: true,
          },
        },
      },
    });

    const formattedTrainers = trainers.map((t: any) => ({
      id: t.id,
      name: t.name,
      email: t.email,
      title: t.trainerProfile.title,
      category: t.trainerProfile.specialty,
      experience: t.trainerProfile.experience,
      rating: t.trainerProfile.rating,
      reviewsCount: t.trainerProfile.reviewsCount,
      feeMonthlyINR: t.trainerProfile.feeMonthlyINR,
      feeQuarterlyINR: t.trainerProfile.feeQuarterlyINR,
      skills: t.trainerProfile.skills,
      bio: t.trainerProfile.bio,
      avatarBg: t.trainerProfile.avatarBg,
      verified: t.trainerProfile.verified,
      welcomeMessage: t.trainerProfile.welcomeMessage,
    }));

    res.json({
      success: true,
      trainers: formattedTrainers,
      activeAssignment: activeBooking
        ? {
            trainerClientId: activeBooking.id,
            billingCycle: activeBooking.billingCycle,
            trainer: {
              id: activeBooking.trainer.id,
              name: activeBooking.trainer.name,
              email: activeBooking.trainer.email,
              title: activeBooking.trainer.trainerProfile?.title,
              category: activeBooking.trainer.trainerProfile?.specialty,
              experience: activeBooking.trainer.trainerProfile?.experience,
              avatarBg: activeBooking.trainer.trainerProfile?.avatarBg,
              welcomeMessage: activeBooking.trainer.trainerProfile?.welcomeMessage,
            },
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/trainers/hire
export const hireTrainer = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const clientId = req.user.id;
    const { trainerId, billingCycle = 'monthly' } = req.body;

    if (!trainerId) throw new AppError('trainerId is required.', 400);

    const trainer = await prismaAny.user.findUnique({
      where: { id: String(trainerId) },
      include: { trainerProfile: true },
    });
    if (!trainer || trainer.role !== 'TRAINER' || !trainer.trainerProfile) {
      throw new AppError('Trainer not found.', 404);
    }

    const assignment = await prisma.$transaction(async (tx: any) => {
      await tx.trainerClient.updateMany({
        where: { clientId, status: 'active' },
        data: { status: 'ended' },
      });

      const record = await tx.trainerClient.upsert({
        where: { trainerId_clientId: { trainerId: trainer.id, clientId } },
        update: { status: 'active', billingCycle },
        create: { trainerId: trainer.id, clientId, status: 'active', billingCycle },
      });

      const msgCount = await tx.directMessage.count({ where: { trainerClientId: record.id } });
      if (msgCount === 0) {
        await tx.directMessage.create({
          data: {
            trainerClientId: record.id,
            senderId: trainer.id,
            content: trainer.trainerProfile.welcomeMessage,
          },
        });
      }

      return record;
    });

    res.status(201).json({
      success: true,
      trainerClientId: assignment.id,
      trainer: {
        id: trainer.id,
        name: trainer.name,
        email: trainer.email,
        title: trainer.trainerProfile.title,
        category: trainer.trainerProfile.specialty,
        experience: trainer.trainerProfile.experience,
        avatarBg: trainer.trainerProfile.avatarBg,
        welcomeMessage: trainer.trainerProfile.welcomeMessage,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/trainers/release
export const releaseTrainer = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const clientId = req.user.id;
    await prismaAny.trainerClient.updateMany({
      where: { clientId, status: 'active' },
      data: { status: 'ended' },
    });
    res.json({ success: true, message: 'Trainer released.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/trainers/clients — For logged-in TRAINER to view assigned clients
export const getTrainerClients = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const trainerId = req.user.id;
    if (req.user.role?.toUpperCase() !== 'TRAINER') {
      throw new AppError('Trainer access required.', 403);
    }

    const assignments = await prismaAny.trainerClient.findMany({
      where: { trainerId, status: 'active' },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            fitnessProfile: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      success: true,
      clients: assignments.map((a: any) => ({
        trainerClientId: a.id,
        billingCycle: a.billingCycle,
        client: a.client,
        lastMessage: a.messages?.[0] || null,
      })),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/trainers/messages/:trainerClientId
export const getDirectMessages = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { trainerClientId } = req.params;

    const link = await prismaAny.trainerClient.findUnique({ where: { id: trainerClientId } });
    if (!link) throw new AppError('Conversation not found.', 404);
    if (link.trainerId !== userId && link.clientId !== userId) {
      throw new AppError('Unauthorized.', 403);
    }

    const messages = await prismaAny.directMessage.findMany({
      where: { trainerClientId },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });

    res.json({ success: true, messages });
  } catch (err) {
    next(err);
  }
};

// POST /api/trainers/messages/:trainerClientId
export const sendDirectMessage = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { trainerClientId } = req.params;
    const { content } = req.body;

    if (!content || !String(content).trim()) {
      throw new AppError('Message content is required.', 400);
    }

    const link = await prismaAny.trainerClient.findUnique({ where: { id: trainerClientId } });
    if (!link) throw new AppError('Conversation not found.', 404);
    if (link.trainerId !== userId && link.clientId !== userId) {
      throw new AppError('Unauthorized.', 403);
    }

    const message = await prismaAny.directMessage.create({
      data: {
        trainerClientId,
        senderId: userId,
        content: String(content).trim(),
      },
    });

    const recipientId = link.trainerId === userId ? link.clientId : link.trainerId;
    broadcastRealtimeEvent('DIRECT_MESSAGE', {
      userId: recipientId,
      trainerClientId,
      message,
    });

    res.status(201).json({ success: true, message });
  } catch (err) {
    next(err);
  }
};

// PUT /api/trainers/profile — Update logged-in trainer's professional profile
export const updateTrainerProfile = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    if (req.user.role?.toUpperCase() !== 'TRAINER') {
      throw new AppError('Trainer access required.', 403);
    }

    const {
      title,
      specialty,
      experience,
      bio,
      skills,
      feeMonthlyINR,
      feeQuarterlyINR,
      welcomeMessage,
    } = req.body;

    const parsedMonthly = feeMonthlyINR !== undefined ? Number(feeMonthlyINR) : undefined;
    const parsedQuarterly = feeQuarterlyINR !== undefined ? Number(feeQuarterlyINR) : undefined;

    if (parsedMonthly !== undefined && (!Number.isFinite(parsedMonthly) || parsedMonthly < 0)) {
      throw new AppError('Monthly fee must be a valid non-negative INR amount.', 400);
    }
    if (parsedQuarterly !== undefined && (!Number.isFinite(parsedQuarterly) || parsedQuarterly < 0)) {
      throw new AppError('Quarterly fee must be a valid non-negative INR amount.', 400);
    }

    const skillsArray = Array.isArray(skills)
      ? skills.map((s: any) => String(s).trim()).filter(Boolean)
      : typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;

    const trainerProfile = await prismaAny.trainerProfile.upsert({
      where: { userId },
      update: {
        ...(title !== undefined && { title: String(title).trim() }),
        ...(specialty !== undefined && { specialty: String(specialty).trim() }),
        ...(experience !== undefined && { experience: String(experience).trim() }),
        ...(bio !== undefined && { bio: String(bio).trim() }),
        ...(skillsArray !== undefined && { skills: skillsArray }),
        ...(parsedMonthly !== undefined && { feeMonthlyINR: Math.round(parsedMonthly) }),
        ...(parsedQuarterly !== undefined && { feeQuarterlyINR: Math.round(parsedQuarterly) }),
        ...(welcomeMessage !== undefined && { welcomeMessage: String(welcomeMessage).trim() }),
      },
      create: {
        userId,
        title: String(title || 'Certified Personal Trainer').trim(),
        specialty: String(specialty || 'Strength & Conditioning').trim(),
        experience: String(experience || '5+ Years Exp').trim(),
        bio: String(bio || '').trim(),
        skills: skillsArray || ['Strength Training', 'Nutrition Coaching'],
        feeMonthlyINR: parsedMonthly !== undefined ? Math.round(parsedMonthly) : 2499,
        feeQuarterlyINR: parsedQuarterly !== undefined ? Math.round(parsedQuarterly) : 6499,
        welcomeMessage: String(welcomeMessage || 'Welcome! Ready to train together.').trim(),
      },
    });

    res.json({ success: true, trainerProfile });
  } catch (err) {
    next(err);
  }
};
