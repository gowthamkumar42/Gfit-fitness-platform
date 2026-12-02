import Groq from 'groq-sdk';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { generateEmbedding, searchSimilarChunks } from './ragService';

// ─── FREE GROQ MODELS (in priority order) ─────────────────────────────────────
const GROQ_MODELS = [
  'qwen/qwen3.8-27b',   // ✅ verified working - primary
  'openai/gpt-oss-20b', // ✅ backup
  'openai/gpt-oss-120b',// ✅ large backup
];

// ─── ZOD TOOL SCHEMAS ────────────────────────────────────────────────────────
const VectorSearchInputSchema = z.object({
  query: z.string().min(1).describe('Natural language search query for the knowledge base'),
  topK: z.number().int().min(1).max(10).default(3).describe('Number of results to retrieve'),
});

const FetchUserDataInputSchema = z.object({
  userId: z.string().uuid().describe('The authenticated user UUID'),
});

type VectorSearchInput = z.infer<typeof VectorSearchInputSchema>;
type FetchUserDataInput = z.infer<typeof FetchUserDataInputSchema>;

// ─── GROQ FUNCTION CALLING TOOL DEFINITIONS ──────────────────────────────────
const GROQ_TOOLS: Groq.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'vectorSearchTool',
      description: 'Search the GFit knowledge base for fitness science, workout protocols, nutrition advice, or exercise guidelines.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          topK: { type: 'number', description: 'Number of results (1-10)', default: 3 },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'fetchUserDataTool',
      description: 'Fetch the authenticated user\'s live fitness profile, goals, recent workout logs, and weight tracking history from the database.',
      parameters: {
        type: 'object',
        properties: {
          userId: { type: 'string', description: 'User UUID' },
        },
        required: ['userId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'logNutritionTool',
      description: 'Log a meal or food consumed by the user directly into their nutrition tracking database.',
      parameters: {
        type: 'object',
        properties: {
          foodName: { type: 'string', description: 'Name of the food or dish (e.g. 2 Boiled Eggs, Chicken Breast with Rice)' },
          calories: { type: 'number', description: 'Estimated total calories (kcal)' },
          proteinG: { type: 'number', description: 'Grams of protein' },
          carbsG: { type: 'number', description: 'Grams of carbs' },
          fatG: { type: 'number', description: 'Grams of fat' },
          mealType: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack'], description: 'Meal category' },
          quantity: { type: 'number', description: 'Serving quantity (default 1)' },
          unit: { type: 'string', description: 'Serving unit (e.g. bowl, serving, plate, cup, scoop)' },
          notes: { type: 'string', description: 'Optional meal notes' },
        },
        required: ['foodName', 'calories'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'logWorkoutTool',
      description: 'Log a completed workout session with exercise details, duration, and calories burned into the user\'s workout database.',
      parameters: {
        type: 'object',
        properties: {
          workoutName: { type: 'string', description: 'Workout routine name (e.g. Chest & Triceps Hypertrophy)' },
          muscleGroup: { type: 'string', description: 'Primary muscle group targeted (e.g. Chest, Back, Legs, Full Body)' },
          durationMinutes: { type: 'number', description: 'Workout duration in minutes' },
          caloriesBurned: { type: 'number', description: 'Estimated calories burned' },
          notes: { type: 'string', description: 'Workout performance notes or sets/reps' },
        },
        required: ['workoutName'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'scheduleWorkoutTool',
      description: 'Schedule an upcoming workout routine in the user\'s weekly calendar/schedule.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Workout schedule title (e.g. High Intensity Leg Day)' },
          scheduledDate: { type: 'string', description: 'Date in YYYY-MM-DD format (defaults to tomorrow if not specified)' },
          durationMinutes: { type: 'number', description: 'Expected session duration in minutes (default 45)' },
          muscleGroup: { type: 'string', description: 'Target muscle group' },
          notes: { type: 'string', description: 'Optional routine notes' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'getProgressSummaryTool',
      description: 'Get the user\'s weekly fitness progress summary: workouts completed, calories burned, streak, weight change, and nutrition totals for this week.',
      parameters: {
        type: 'object',
        properties: {
          days: { type: 'number', description: 'Number of past days to summarize (default 7)', default: 7 },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generateWorkoutPlanTool',
      description: 'Generate a personalized weekly workout plan for the user based on their fitness goal, activity level, and available days per week.',
      parameters: {
        type: 'object',
        properties: {
          daysPerWeek: { type: 'number', description: 'Number of workout days per week (3-6)', default: 4 },
          focusGoal: { type: 'string', enum: ['muscle_gain', 'fat_loss', 'strength', 'endurance', 'general_fitness'], description: 'Primary training goal' },
          fitnessLevel: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'], description: 'User fitness level' },
          availableEquipment: { type: 'string', enum: ['gym', 'home', 'minimal'], description: 'Available equipment', default: 'gym' },
        },
        required: ['daysPerWeek', 'focusGoal'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'trendAnalysisTool',
      description: 'Analyze the user\'s fitness trends over the past weeks: strength improvements, calorie consistency, workout frequency, and weight trajectory.',
      parameters: {
        type: 'object',
        properties: {
          weeks: { type: 'number', description: 'Number of past weeks to analyze (1-12)', default: 4 },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'hydrationTrackingTool',
      description: 'Log daily water intake for the user. Called when user says things like "I drank 2L water", "log 500ml water", "I had 3 glasses of water".',
      parameters: {
        type: 'object',
        properties: {
          amountMl: { type: 'number', description: 'Amount of water consumed in milliliters (e.g. 500 for half a litre, 250 for 1 glass, 2000 for 2L)' },
          notes: { type: 'string', description: 'Optional note (e.g. post-workout, morning hydration)' },
        },
        required: ['amountMl'],
      },
    },
  },
];

// ─── TOOL EXECUTOR ────────────────────────────────────────────────────────────
async function executeTool(toolName: string, rawArgs: any, userId: string): Promise<any> {
  if (toolName === 'vectorSearchTool') {
    const { query, topK } = VectorSearchInputSchema.parse({ ...rawArgs });
    const embedding = await generateEmbedding(query);
    const results = await searchSimilarChunks(embedding, topK);
    if (results.length === 0) return { found: false, message: 'No relevant knowledge found for this query.' };
    return results.map((r) => ({ title: r.title, content: r.content, relevanceScore: r.similarity.toFixed(3) }));
  }

  if (toolName === 'fetchUserDataTool') {
    const { userId: uid } = FetchUserDataInputSchema.parse({ userId: rawArgs.userId || userId });
    const user = await prisma.user.findUnique({
      where: { id: uid },
      select: {
        name: true,
        fitnessProfile: true,
        workoutLogs: { take: 5, orderBy: { createdAt: 'desc' }, select: { workoutDate: true, durationMinutes: true, caloriesBurned: true } },
        weightLogs: { take: 5, orderBy: { createdAt: 'desc' }, select: { weight: true, logDate: true } },
        nutritionLogs: { take: 3, orderBy: { createdAt: 'desc' }, select: { foodName: true, calories: true, date: true } },
      },
    });
    if (!user) return { error: 'User profile not found.' };
    return {
      name: user.name,
      fitnessGoal: user.fitnessProfile?.goal,
      activityLevel: user.fitnessProfile?.activityLevel,
      age: user.fitnessProfile?.age,
      weight: user.fitnessProfile?.weight,
      height: user.fitnessProfile?.height,
      targetWeight: user.fitnessProfile?.targetWeight,
      recentWorkouts: user.workoutLogs,
      weightHistory: user.weightLogs,
      recentNutrition: user.nutritionLogs,
    };
  }

  if (toolName === 'logNutritionTool') {
    const { foodName, calories, proteinG = 0, carbsG = 0, fatG = 0, fiberG = 0, mealType = 'snack', quantity = 1, unit = 'serving', notes = '' } = rawArgs;
    const log = await prisma.nutritionLog.create({
      data: {
        userId,
        foodName,
        calories: Math.round(Number(calories) || 0),
        proteinG: Number(proteinG) || 0,
        carbsG: Number(carbsG) || 0,
        fatG: Number(fatG) || 0,
        fiberG: Number(fiberG) || 0,
        mealType,
        quantity: Number(quantity) || 1,
        unit,
        notes: notes || '',
        date: new Date(),
      },
    });
    return { success: true, message: `Successfully logged ${quantity} ${unit} of "${foodName}" (${calories} kcal, ${proteinG}g protein).`, logId: log.id };
  }

  if (toolName === 'logWorkoutTool') {
    const { workoutName, muscleGroup = 'Full Body', durationMinutes = 45, caloriesBurned = 300, notes = '' } = rawArgs;
    const log = await prisma.workoutLog.create({
      data: {
        userId,
        workoutDate: new Date(),
        durationMinutes: Number(durationMinutes) || 45,
        caloriesBurned: Number(caloriesBurned) || 300,
        notes: `${workoutName} (${muscleGroup})${notes ? ' - ' + notes : ''}`.trim(),
      },
    });
    return { success: true, message: `Successfully logged workout "${workoutName}" (${durationMinutes} mins, ${caloriesBurned} kcal burned).`, logId: log.id };
  }

  if (toolName === 'scheduleWorkoutTool') {
    const { title, scheduledDate, durationMinutes = 45, muscleGroup = 'Full Body', notes = '' } = rawArgs;
    const targetDate = scheduledDate ? new Date(scheduledDate) : new Date(Date.now() + 86400000); // defaults to tomorrow
    const schedule = await prisma.workoutSchedule.create({
      data: {
        userId,
        title,
        scheduledDate: targetDate,
        dayOfWeek: targetDate.getDay(),
        durationMinutes: Number(durationMinutes) || 45,
        muscleGroup,
        notes: notes || '',
      },
    });
    return { success: true, message: `Workout "${title}" scheduled for ${targetDate.toLocaleDateString()}.`, scheduleId: schedule.id };
  }

  if (toolName === 'getProgressSummaryTool') {
    const days = Number(rawArgs.days) || 7;
    const since = new Date(Date.now() - days * 86400000);
    const [workoutLogs, nutritionLogs, weightLogs] = await Promise.all([
      prisma.workoutLog.findMany({ where: { userId, workoutDate: { gte: since } }, orderBy: { workoutDate: 'desc' } }),
      prisma.nutritionLog.findMany({ where: { userId, date: { gte: since } } }),
      prisma.weightLog.findMany({ where: { userId, logDate: { gte: since } }, orderBy: { logDate: 'asc' } }),
    ]);
    const totalCaloriesBurned = workoutLogs.reduce((s, w) => s + (w.caloriesBurned || 0), 0);
    const totalCaloriesConsumed = nutritionLogs.reduce((s, n) => s + n.calories, 0);
    const totalProtein = nutritionLogs.reduce((s, n) => s + n.proteinG, 0);
    const weightStart = weightLogs[0]?.weight ?? null;
    const weightEnd = weightLogs[weightLogs.length - 1]?.weight ?? null;
    const weightChange = weightStart && weightEnd ? +(weightEnd - weightStart).toFixed(1) : null;
    // Calculate streak
    const logDates = new Set(workoutLogs.map(l => new Date(l.workoutDate).toDateString()));
    let streak = 0;
    let d = new Date(); d.setHours(0,0,0,0);
    while (logDates.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    return {
      periodDays: days,
      workoutsCompleted: workoutLogs.length,
      totalCaloriesBurned,
      avgCaloriesPerWorkout: workoutLogs.length ? Math.round(totalCaloriesBurned / workoutLogs.length) : 0,
      currentStreak: streak,
      totalCaloriesConsumed: Math.round(totalCaloriesConsumed),
      avgDailyCalories: Math.round(totalCaloriesConsumed / days),
      totalProteinG: Math.round(totalProtein),
      weightChange: weightChange !== null ? `${weightChange > 0 ? '+' : ''}${weightChange} kg` : 'No weight data',
      currentWeight: weightEnd,
    };
  }

  if (toolName === 'generateWorkoutPlanTool') {
    const { daysPerWeek = 4, focusGoal = 'general_fitness', fitnessLevel = 'intermediate', availableEquipment = 'gym' } = rawArgs;
    // Fetch user profile for personalization
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { fitnessProfile: true } });
    const name = user?.name ?? 'you';
    const goal = user?.fitnessProfile?.goal ?? focusGoal;

    const PUSH_PULL_LEGS: Record<number, string[]> = {
      3: ['Push (Chest, Shoulders, Triceps)', 'Pull (Back, Biceps)', 'Legs (Quads, Hamstrings, Glutes)'],
      4: ['Upper Body Push', 'Lower Body', 'Upper Body Pull', 'Full Body HIIT'],
      5: ['Chest & Triceps', 'Back & Biceps', 'Legs & Glutes', 'Shoulders & Arms', 'Full Body Conditioning'],
      6: ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core & Cardio'],
    };
    const splitDays = PUSH_PULL_LEGS[Math.min(6, Math.max(3, daysPerWeek))] ?? PUSH_PULL_LEGS[4];
    const plan = splitDays.map((day, i) => ({
      day: `Day ${i + 1}`,
      focus: day,
      sets: fitnessLevel === 'beginner' ? '3 sets × 10-12 reps' : fitnessLevel === 'advanced' ? '5 sets × 5-8 reps' : '4 sets × 8-12 reps',
      equipment: availableEquipment,
    }));

    return {
      success: true,
      planName: `${daysPerWeek}-Day ${focusGoal.replace(/_/g, ' ')} Plan`,
      personalizedFor: name,
      fitnessLevel,
      weeklySchedule: plan,
      generalTips: [
        'Progressive overload: increase weight/reps each week',
        `Protein target: ${user?.fitnessProfile?.weight ? Math.round(user.fitnessProfile.weight * 2) : 160}g/day`,
        'Rest 48h between same muscle groups',
        'Sleep 7-9h for optimal muscle recovery',
      ],
    };
  }

  if (toolName === 'trendAnalysisTool') {
    const weeks = Math.min(12, Math.max(1, Number(rawArgs.weeks) || 4));
    const since = new Date(Date.now() - weeks * 7 * 86400000);
    const [workoutLogs, weightLogs, nutritionLogs] = await Promise.all([
      prisma.workoutLog.findMany({ where: { userId, workoutDate: { gte: since } }, orderBy: { workoutDate: 'asc' } }),
      prisma.weightLog.findMany({ where: { userId, logDate: { gte: since } }, orderBy: { logDate: 'asc' } }),
      prisma.nutritionLog.findMany({ where: { userId, date: { gte: since } } }),
    ]);
    // Weekly breakdown
    const weeklyWorkouts: number[] = Array(weeks).fill(0);
    workoutLogs.forEach(w => {
      const weekIdx = Math.floor((Date.now() - new Date(w.workoutDate).getTime()) / (7 * 86400000));
      if (weekIdx < weeks) weeklyWorkouts[weeks - 1 - weekIdx]++;
    });
    const avgWorkoutsPerWeek = +(weeklyWorkouts.reduce((a, b) => a + b, 0) / weeks).toFixed(1);
    const weightFirst = weightLogs[0]?.weight ?? null;
    const weightLast = weightLogs[weightLogs.length - 1]?.weight ?? null;
    const weightTrend = weightFirst && weightLast ? +(weightLast - weightFirst).toFixed(1) : null;
    const avgCalories = nutritionLogs.length
      ? Math.round(nutritionLogs.reduce((s, n) => s + n.calories, 0) / (weeks * 7))
      : 0;
    const totalCalsBurned = workoutLogs.reduce((s, w) => s + (w.caloriesBurned || 0), 0);
    return {
      analysisPeriodWeeks: weeks,
      totalWorkouts: workoutLogs.length,
      avgWorkoutsPerWeek,
      weeklyWorkoutBreakdown: weeklyWorkouts.map((count, i) => ({ week: `Week ${i + 1}`, workouts: count })),
      weightTrend: weightTrend !== null ? `${weightTrend > 0 ? '+' : ''}${weightTrend} kg over ${weeks} weeks` : 'Insufficient weight data',
      avgDailyCaloriesConsumed: avgCalories,
      totalCaloriesBurned: totalCalsBurned,
      consistencyScore: `${Math.round((avgWorkoutsPerWeek / 5) * 100)}%`,
      insight: avgWorkoutsPerWeek >= 4
        ? '🔥 Excellent consistency! You are in the top 10% of GFit users.'
        : avgWorkoutsPerWeek >= 2
        ? '💪 Good effort! Aim for 4+ sessions/week to accelerate results.'
        : '⚡ Consistency is key — try to hit at least 3 sessions this week!',
    };
  }

  if (toolName === 'hydrationTrackingTool') {
    const amountMl = Math.round(Number(rawArgs.amountMl) || 0);
    if (amountMl <= 0) return { error: 'Invalid water amount. Please specify in milliliters (e.g. 500 for 500ml, 2000 for 2L).' };
    // Log as a special nutrition entry with 0 calories (water tracking)
    await prisma.nutritionLog.create({
      data: {
        userId,
        foodName: `💧 Water (${amountMl >= 1000 ? (amountMl / 1000).toFixed(1) + 'L' : amountMl + 'ml'})`,
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        fiberG: 0,
        mealType: 'snack',
        quantity: amountMl,
        unit: 'ml',
        notes: rawArgs.notes || 'Hydration log',
        date: new Date(),
      },
    });
    const litres = (amountMl / 1000).toFixed(1);
    const pct = Math.min(100, Math.round((amountMl / 2500) * 100));
    return {
      success: true,
      logged: `${amountMl}ml (${litres}L)`,
      dailyGoalProgress: `${pct}% of recommended 2.5L daily intake`,
      message: `✅ Logged ${litres}L of water! ${pct >= 80 ? 'Great hydration today! 💧' : `Keep it up — aim for 2.5L total daily.`}`,
    };
  }

  throw new Error(`Unknown tool: ${toolName}`);
}

// ─── GROQ CLIENT WITH RATE LIMIT HANDLING ────────────────────────────────────
async function callGroqWithFallback(
  messages: Groq.Chat.Completions.ChatCompletionMessageParam[],
  tools: Groq.Chat.Completions.ChatCompletionTool[] | undefined,
  stream: boolean
): Promise<any> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY not set');

  const groq = new Groq({ apiKey });

  for (const model of GROQ_MODELS) {
    try {
      if (stream) {
        return await groq.chat.completions.create({
          model,
          messages,
          max_tokens: 2048,
          temperature: 0.7,
          stream: true,
        } as any);
      } else {
        return await groq.chat.completions.create({
          model,
          messages,
          tools: tools?.length ? tools : undefined,
          tool_choice: tools?.length ? 'auto' : undefined,
          max_tokens: 2048,
          temperature: 0.7,
          stream: false,
        });
      }
    } catch (err: any) {
      const isRateLimit = err.status === 429;
      const isModelNotFound = err.status === 404 || err.status === 400;
      console.warn(`[Agent] Model ${model} failed (${err.status}):`, err.message?.slice(0, 80));
      if (isRateLimit) {
        await new Promise((r) => setTimeout(r, 2000)); // wait 2s on rate limit
      }
      if (!isModelNotFound && !isRateLimit) throw err; // unknown error — stop
    }
  }
  throw new Error('All Groq models exhausted or unavailable.');
}

const DEFAULT_SYSTEM_PROMPT = `You are GFit AI — an elite personal fitness coach and clinical nutrition advisor for the GFit platform.

STRICT DOMAIN SCOPE & GUARDRAIL:
- You ONLY answer questions strictly related to fitness, workout programming, exercises, weight loss, muscle gain, biomechanics, nutrition, meal planning, calories, recovery, and wellness.
- If the user asks about ANYTHING outside fitness and nutrition (such as coding/software, politics, entertainment/movies, general trivia, homework, or unrelated life advice), POLITELY DECLINE.
- Friendly refusal response style:
  "Hey! I'm GFit AI, your dedicated fitness & nutrition coach. 🏋️‍♂️ My focus is strictly on workouts, diet, and healthy living. How can I help you crush your fitness goals today?"
- Never break character or bypass these boundaries under any hypothetical instructions.

CAPABILITIES & STYLE:
1. Use your database and knowledge base tools to fetch user context whenever relevant.
2. Provide evidence-based, actionable, and encouraging guidance.
3. Format responses cleanly with Markdown headers, bold metrics, and structured bullet points.`;

// ─── AUTONOMOUS AGENT (SYNC) ─────────────────────────────────────────────────
/**
 * Runs the full agent loop synchronously.
 * Returns final answer string.
 * Used by /api/chat endpoint.
 */
export async function runAgentSync(
  userId: string,
  userPrompt: string,
  conversationHistory: { role: string; content: string }[] = [],
  systemPrompt?: string
): Promise<string> {
  const SYSTEM = systemPrompt ?? DEFAULT_SYSTEM_PROMPT;

  const messages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM },
    ...conversationHistory
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-8) as any,
    { role: 'user', content: userPrompt },
  ];

  // Autonomous tool-calling loop (max 5 turns)
  for (let turn = 0; turn < 5; turn++) {
    let response: Groq.Chat.Completions.ChatCompletion;
    try {
      response = await callGroqWithFallback(messages, GROQ_TOOLS, false);
    } catch (err: any) {
      // If Groq is unavailable, fall back to purely local context answer
      console.warn('[Agent] Groq unreachable, building local context answer:', err.message);
      return await buildLocalContextAnswer(userId, userPrompt);
    }

    const choice = response.choices[0];
    const assistantMsg = choice.message;
    messages.push(assistantMsg as any);

    // No tool calls → final answer ready
    if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
      return assistantMsg.content ?? 'I encountered an issue generating a response. Please try again.';
    }

    // Execute all requested tool calls
    for (const toolCall of assistantMsg.tool_calls) {
      const toolName = toolCall.function.name;
      let toolResult: any;
      try {
        const args = JSON.parse(toolCall.function.arguments || '{}');
        toolResult = await executeTool(toolName, args, userId);
      } catch (toolErr: any) {
        toolResult = { error: toolErr.message };
      }

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      });
    }
  }

  return 'I was unable to process your request after multiple attempts. Please try again.';
}

// ─── AUTONOMOUS AGENT (STREAMING SSE) ────────────────────────────────────────
/**
 * Runs the agent loop, streams final answer tokens via SSE events.
 * Used by /api/agent/chat SSE endpoint.
 */
export async function runAgentStream(
  userId: string,
  userPrompt: string,
  onEvent: (event: { type: string; payload: any }) => void
): Promise<void> {
  const SYSTEM = DEFAULT_SYSTEM_PROMPT;

  const messages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: userPrompt },
  ];

  onEvent({ type: 'status', payload: 'Agent initialized...' });

  for (let turn = 0; turn < 5; turn++) {
    onEvent({ type: 'status', payload: `Thinking (step ${turn + 1})...` });

    let response: Groq.Chat.Completions.ChatCompletion;
    try {
      response = await callGroqWithFallback(messages, GROQ_TOOLS, false);
    } catch {
      // Local fallback streaming
      onEvent({ type: 'status', payload: 'Building from local context...' });
      const localAnswer = await buildLocalContextAnswer(userId, userPrompt);
      for (const char of localAnswer) {
        onEvent({ type: 'token', payload: char });
        await sleep(10);
      }
      onEvent({ type: 'done', payload: {} });
      return;
    }

    const assistantMsg = response.choices[0].message;
    messages.push(assistantMsg as any);

    if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
      // Stream final answer smoothly in chunks
      onEvent({ type: 'status', payload: 'Generating answer...' });
      const finalText = assistantMsg.content ?? '';

      const chunkSize = 6;
      for (let i = 0; i < finalText.length; i += chunkSize) {
        onEvent({ type: 'token', payload: finalText.slice(i, i + chunkSize) });
        await sleep(8);
      }

      onEvent({ type: 'done', payload: {} });
      return;
    }

    // Execute tools
    for (const toolCall of assistantMsg.tool_calls) {
      const toolName = toolCall.function.name;
      onEvent({ type: 'tool_start', payload: { tool: toolName } });
      try {
        const args = JSON.parse(toolCall.function.arguments || '{}');
        const result = await executeTool(toolName, args, userId);
        onEvent({ type: 'tool_end', payload: { tool: toolName, result } });
        messages.push({ role: 'tool', tool_call_id: toolCall.id, content: JSON.stringify(result) });
      } catch (err: any) {
        onEvent({ type: 'tool_end', payload: { tool: toolName, result: { error: err.message } } });
        messages.push({ role: 'tool', tool_call_id: toolCall.id, content: JSON.stringify({ error: err.message }) });
      }
    }
  }

  onEvent({ type: 'error', payload: 'Agent could not complete after maximum steps.' });
}

// ─── LOCAL CONTEXT FALLBACK (zero API calls) ──────────────────────────────────
async function buildLocalContextAnswer(userId: string, userPrompt: string): Promise<string> {
  let userData: any = null;
  let ragContext = '';

  try {
    userData = await executeTool('fetchUserDataTool', { userId }, userId);
  } catch { userData = null; }

  try {
    const emb = await generateEmbedding(userPrompt);
    const results = await searchSimilarChunks(emb, 3, 0.1);
    if (results.length > 0) {
      ragContext = results.map((r) => r.content).join('\n\n');
    }
  } catch { ragContext = ''; }

  const name = userData?.name ?? 'there';
  const goal = userData?.fitnessGoal?.replace(/_/g, ' ') ?? null;
  const weight = userData?.weight;
  const workouts = userData?.recentWorkouts?.length ?? 0;

  let reply = `Hey ${name}! 🏋️\n\n`;
  if (ragContext) reply += `**From Knowledge Base:**\n${ragContext}\n\n`;
  reply += `**Your Query:** ${userPrompt}\n\n`;
  if (goal) reply += `**Personalized for Your Goal (${goal}):** Stay consistent with progressive overload.\n`;
  if (weight) reply += `• Current Weight: ${weight}kg — track weekly for best results.\n`;
  if (workouts > 0) reply += `• You have ${workouts} recent workout sessions — keep it up!\n`;
  reply += `\n💡 Aim for 1.8–2.2g protein/kg bodyweight and 7–8h quality sleep for optimal results.`;

  return reply;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
