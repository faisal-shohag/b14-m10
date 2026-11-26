import { Router } from 'express';
import { optionalAuth } from '../../middlewares/auth.js';
import { chatLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { str } from '../../shared/validate.js';
import { chatService } from './chat.service.js';

export const chatRouter = Router();

// Retrieve FAQ quick suggestion questions
chatRouter.get('/faq', (_req, res) => {
  sendResponse(res, { data: chatService.getFaqSuggestions() });
});

// Send a question to Gemini AI platform assistant
chatRouter.post('/', chatLimiter, optionalAuth, async (req, res) => {
  const message = str(req.body.message, 'Message', { min: 1, max: 2000 });
  const previousInteractionId =
    typeof req.body.previousInteractionId === 'string' && req.body.previousInteractionId.trim()
      ? req.body.previousInteractionId.trim()
      : undefined;

  let history: { role: 'user' | 'assistant'; text: string }[] | undefined;
  if (Array.isArray(req.body.history)) {
    history = req.body.history
      .filter((h: unknown) => h && typeof h === 'object' && ('role' in h) && ('text' in h))
      .map((h: { role: unknown; text: unknown }) => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        text: String(h.text ?? '').slice(0, 1000),
      })) as { role: 'user' | 'assistant'; text: string }[];
  }

  const result = await chatService.sendMessage({
    message,
    previousInteractionId,
    history,
    user: req.user
      ? {
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
        }
      : undefined,
  });

  sendResponse(res, { data: result });
});
