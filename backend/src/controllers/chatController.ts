import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { runAgentSync } from '../services/agentService';

const GFit_SYSTEM = `You are GFit AI — an elite personal fitness coach and clinical nutrition advisor for the GFit platform.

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

/**
 * POST /api/chat
 * Uses our GFit RAG Agent (Groq LLM + vectorSearchTool + fetchUserDataTool).
 * No hardcoded answers — every response is dynamically generated.
 */
export const chat = async (req: any, res: Response): Promise<void> => {
  try {
    const { messages, userProfile } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'messages[] is required.' });
      return;
    }

    const userMessage = messages[messages.length - 1]?.content ?? '';
    if (!userMessage.trim()) {
      res.status(400).json({ error: 'Last message content is empty.' });
      return;
    }

    // Custom trainer persona system prompt (if set by frontend)
    const customSysMsg = messages.find((m: any) => m.role === 'system')?.content;
    const systemPrompt = customSysMsg ? `${customSysMsg}\n\n${GFit_SYSTEM}` : GFit_SYSTEM;

    // Conversation history (last 8 turns, user + assistant only)
    const history = messages
      .filter((m: any) => (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-8);

    const userId = req.user?.id ?? 'anonymous';

    // Run GFit RAG Agent (auto tool-calling + Groq LLM)
    const reply = await runAgentSync(userId, userMessage, history, systemPrompt);

    // Persist chat history
    if (req.user?.id) {
      await prisma.chatMessage
        .createMany({
          data: [
            { userId: req.user.id, role: 'user', content: userMessage },
            { userId: req.user.id, role: 'assistant', content: reply },
          ],
        })
        .catch(() => {});
    }

    res.json({ success: true, message: reply, model: 'gfit-rag-agent' });
  } catch (err: any) {
    console.error('[Chat]', err.message);
    res.status(500).json({ error: 'GFit AI temporarily unavailable. Please try again.' });
  }
};
