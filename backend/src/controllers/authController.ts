import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const generateAccessToken = (id: string): string => {
  const secret = process.env.JWT_SECRET || 'secret';
  return jwt.sign({ id }, secret, { expiresIn: '15m' });
};

const generateRefreshToken = (id: string): string => {
  const secret = process.env.JWT_REFRESH_SECRET || 'refreshsecret';
  return jwt.sign({ id }, secret, { expiresIn: '7d' });
};

const getCookieOptions = (maxAge?: number) => {
  const isProd = process.env.NODE_ENV === 'production';
  const clientUrl = process.env.CLIENT_URL || '';
  const isCrossSite =
    process.env.COOKIE_CROSS_SITE === 'true' ||
    (isProd && !!clientUrl && !clientUrl.includes('localhost') && !clientUrl.includes('127.0.0.1'));

  return {
    httpOnly: true,
    secure: isCrossSite || (isProd && clientUrl.startsWith('https://')),
    sameSite: (isCrossSite ? 'none' : 'lax') as 'none' | 'lax',
    ...(maxAge !== undefined && { maxAge }),
  };
};

const setCookies = (res: Response, accessToken: string, refreshToken: string): void => {
  res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));
};

// POST /api/auth/register (PostgreSQL via Prisma ORM)
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new AppError('Email already registered.', 409);

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'USER',
      },
      include: {
        fitnessProfile: true,
      },
    });

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    setCookies(res, accessToken, refreshToken);

    res.status(201).json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase(),
        onboardingComplete: !!user.fitnessProfile,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login (PostgreSQL via Prisma ORM)
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await (prisma as any).user.findUnique({
      where: { email },
      include: { fitnessProfile: true, trainerProfile: true },
    });

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    setCookies(res, accessToken, refreshToken);

    res.json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase(),
        onboardingComplete: !!user.fitnessProfile,
        fitnessProfile: user.fitnessProfile,
        trainerProfile: user.trainerProfile,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) throw new AppError('No refresh token provided.', 401);

    const secret = process.env.JWT_REFRESH_SECRET || 'refreshsecret';
    const decoded = jwt.verify(token, secret) as { id: string };
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user || user.refreshToken !== token) {
      throw new AppError('Invalid refresh token.', 401);
    }

    const accessToken = generateAccessToken(user.id);
    const newRefreshToken = generateRefreshToken(user.id);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    setCookies(res, accessToken, newRefreshToken);

    res.json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
export const logout = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: { refreshToken: null },
      });
    }

    const clearOpts = getCookieOptions();
    res.clearCookie('accessToken', clearOpts);
    res.clearCookie('refreshToken', clearOpts);
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};
