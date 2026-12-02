import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

/**
 * Compute personalized daily calorie & macro goals from user FitnessProfile.
 * Uses Mifflin-St Jeor BMR × TDEE multiplier + goal-based adjustment.
 */
function computeNutritionGoals(profile: any) {
  // Defaults if no profile
  if (!profile || !profile.weight || !profile.height || !profile.age) {
    return { calorieGoal: 2000, proteinGoal: 120, carbsGoal: 225, fatGoal: 65 };
  }

  const { weight, height, age, gender, activityLevel, goal } = profile;

  // Mifflin-St Jeor BMR (weight in kg, height in cm)
  const bmr =
    gender === 'FEMALE'
      ? 10 * weight + 6.25 * height - 5 * age - 161
      : 10 * weight + 6.25 * height - 5 * age + 5;

  const activityMultipliers: Record<string, number> = {
    SEDENTARY: 1.2,
    LIGHTLY_ACTIVE: 1.375,
    MODERATELY_ACTIVE: 1.55,
    VERY_ACTIVE: 1.725,
    EXTRA_ACTIVE: 1.9,
  };
  const multiplier = activityMultipliers[activityLevel] ?? 1.55;
  let tdee = Math.round(bmr * multiplier);

  // Goal-based calorie adjustment
  if (goal === 'LOSE_WEIGHT') tdee = Math.round(tdee * 0.85);       // -15% deficit
  else if (goal === 'BUILD_MUSCLE') tdee = Math.round(tdee * 1.1);  // +10% surplus

  // Macro split based on goal
  let proteinPct = 0.30, carbsPct = 0.45, fatPct = 0.25;
  if (goal === 'BUILD_MUSCLE') { proteinPct = 0.35; carbsPct = 0.40; fatPct = 0.25; }
  if (goal === 'LOSE_WEIGHT')  { proteinPct = 0.40; carbsPct = 0.35; fatPct = 0.25; }

  const proteinGoal = Math.round((tdee * proteinPct) / 4);  // 4 kcal/g
  const carbsGoal   = Math.round((tdee * carbsPct) / 4);
  const fatGoal     = Math.round((tdee * fatPct) / 9);      // 9 kcal/g

  return { calorieGoal: tdee, proteinGoal, carbsGoal, fatGoal };
}

// POST /api/nutrition
export const addNutritionLog = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { foodName, calories, proteinG, carbsG, fatG, fiberG, mealType, quantity, unit, notes, date } = req.body;

    if (!foodName || calories === undefined) throw new AppError('Food name and calories are required.', 400);

    const parsedCalories = Number(calories);
    if (!Number.isFinite(parsedCalories) || parsedCalories < 0) {
      throw new AppError('Calories must be a valid non-negative number.', 400);
    }

    const toNonNeg = (val: any, fallback = 0) => {
      if (val === undefined || val === null || val === '') return fallback;
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) {
        throw new AppError('Nutrition macro values must be valid non-negative numbers.', 400);
      }
      return n;
    };

    const log = await prisma.nutritionLog.create({
      data: {
        userId,
        foodName: String(foodName).trim(),
        calories: Math.round(parsedCalories),
        proteinG: toNonNeg(proteinG),
        carbsG: toNonNeg(carbsG),
        fatG: toNonNeg(fatG),
        fiberG: toNonNeg(fiberG),
        mealType: mealType || 'snack',
        quantity: toNonNeg(quantity, 1) || 1,
        unit: unit || 'serving',
        notes: notes || '',
        date: date ? new Date(date) : new Date(),
      },
    });

    res.status(201).json({ success: true, log });
  } catch (err) {
    next(err);
  }
};

// GET /api/nutrition
export const getNutritionLogs = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const { date } = req.query;

    const where: any = { userId };
    if (date) {
      const dateStr = String(date).split('T')[0];
      const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
      const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);
      if (!isNaN(startOfDay.getTime())) {
        where.date = { gte: startOfDay, lte: endOfDay };
      }
    }

    // Fetch logs + user fitness profile in parallel
    const [logs, user] = await Promise.all([
      prisma.nutritionLog.findMany({ where, orderBy: { date: 'desc' }, take: 100 }),
      prisma.user.findUnique({ where: { id: userId }, include: { fitnessProfile: true } }),
    ]);

    // Compute daily totals
    const totals = logs.reduce(
      (acc, l) => ({
        calories: acc.calories + l.calories,
        proteinG: acc.proteinG + l.proteinG,
        carbsG: acc.carbsG + l.carbsG,
        fatG: acc.fatG + l.fatG,
        fiberG: acc.fiberG + l.fiberG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
    );

    // Personalized goals derived from user fitness profile (BMR/TDEE)
    const goals = computeNutritionGoals(user?.fitnessProfile);

    res.json({ success: true, count: logs.length, logs, totals, goals });
  } catch (err) {
    next(err);
  }
};

// GET /api/nutrition/foods - Food database search from PostgreSQL
export const searchFoods = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q } = req.query;
    const query = q ? String(q).trim() : '';
    const prismaAny = prisma as any;
    const results = await prismaAny.foodItem.findMany({
      where: query ? { name: { contains: query, mode: 'insensitive' } } : undefined,
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, foods: results });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/nutrition/:id
export const deleteNutritionLog = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const log = await prisma.nutritionLog.findUnique({ where: { id } });
    if (!log) throw new AppError('Nutrition log not found.', 404);
    if (log.userId !== req.user.id) throw new AppError('Unauthorized.', 403);
    await prisma.nutritionLog.delete({ where: { id } });
    res.json({ success: true, message: 'Nutrition log deleted.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/nutrition/weekly - Weekly nutrition analytics
export const getWeeklyNutrition = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const logs = await prisma.nutritionLog.findMany({
      where: { userId, date: { gte: sevenDaysAgo } },
      orderBy: { date: 'asc' },
    });

    // Group by day
    const byDay: Record<string, any> = {};
    logs.forEach((log) => {
      const day = new Date(log.date).toLocaleDateString('en-US', { weekday: 'short' });
      if (!byDay[day]) byDay[day] = { day, calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };
      byDay[day].calories += log.calories;
      byDay[day].proteinG += log.proteinG;
      byDay[day].carbsG += log.carbsG;
      byDay[day].fatG += log.fatG;
    });

    res.json({ success: true, weeklyData: Object.values(byDay) });
  } catch (err) {
    next(err);
  }
};

// POST /api/nutrition/scan - AI Food Lens & Calorie Image Scanner
export const scanFoodImage = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;

    if (!imageBase64) {
      throw new AppError('Image data (base64) is required.', 400);
    }

    // Clean base64 header if sent (e.g. "data:image/jpeg;base64,...")
    const cleanBase64 = imageBase64.replace(/^data:image\/[^;]+;base64,/, '');

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AppError('AI vision service is not configured.', 500);
    }

    const promptText = `You are an elite clinical nutritionist and food computer-vision AI.
Analyze this meal photo carefully.
Identify the food items, estimate the visible portion size, and calculate the nutritional macro breakdown.
Return strict JSON with this exact schema:
{
  "foodName": "Accurate Name of Dish or Food (e.g. Chicken Biryani with Raita, 2 Rotis with Dal & Paneer)",
  "calories": number (estimated total kcal, integer),
  "proteinG": number (estimated grams of protein, float),
  "carbsG": number (estimated grams of carbohydrates, float),
  "fatG": number (estimated grams of fat, float),
  "fiberG": number (estimated grams of dietary fiber, float),
  "mealType": "breakfast" | "lunch" | "dinner" | "snack",
  "servingSize": "e.g. 1 standard plate (~350g)",
  "confidenceScore": number (between 0.0 and 1.0),
  "healthTip": "A crisp 1-2 sentence nutritionist tip about this meal's nutritional density, satiety, and macronutrient balance."
}`;

    const body = {
      contents: [
        {
          parts: [
            { text: promptText },
            {
              inline_data: {
                mime_type: mimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        response_mime_type: 'application/json',
      },
    };

    const modelsToTry = ['gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-3.8-flash'];
    let rawJson: string | undefined;
    let lastError = 'Gemini Vision service unavailable.';

    for (const model of modelsToTry) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        clearTimeout(timeout);

        const data = (await response.json()) as any;
        if (response.ok) {
          rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawJson) break;
          lastError = 'No analysis generated from vision model.';
        } else {
          lastError = data.error?.message || `Gemini Vision error: ${response.status}`;
        }
      } catch (err: any) {
        clearTimeout(timeout);
        lastError = err?.name === 'AbortError' ? `Model ${model} timed out.` : (err?.message || lastError);
      }
    }

    if (!rawJson) {
      throw new AppError(lastError, 502);
    }

    const cleanedJson = rawJson.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleanedJson);
    res.json({ success: true, analysis: parsed });
  } catch (err) {
    next(err);
  }
};
