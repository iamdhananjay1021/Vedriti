import { z } from 'zod';
import * as assistant from '../services/vedicAiService.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

export const AskSchema = z.object({
  text: z.string().trim().min(2, 'Please type your question').max(500, 'Please keep the question under 500 characters'),
  language: z.enum(['hi', 'en']).default('hi'),
});

export const FeedbackSchema = z.object({
  messageId: z.string().regex(/^[a-f\d]{24}$/i, 'Message not found'),
  feedback: z.enum(['helpful', 'unhelpful']),
});

export const getMyAssistantChat = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await assistant.getChat(req.userId) });
});

export const askAssistant = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await assistant.ask(req.user, req.body.text, req.body.language) });
});

export const resetAssistantChat = asyncHandler(async (req, res) => {
  await assistant.resetChat(req.userId);
  res.json({ success: true, data: { reset: true } });
});

export const submitFeedback = asyncHandler(async (req, res) => {
  await assistant.rateMessage(req.userId, req.body.messageId, req.body.feedback);
  res.json({ success: true, data: { saved: true } });
});
