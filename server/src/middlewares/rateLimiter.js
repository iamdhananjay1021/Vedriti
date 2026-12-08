import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const isChatRead = (req) => req.method === 'GET' && /^\/(me\/pandit-chat|admin\/pandit-chats|chat-images)/.test(req.path);

export const generalLimiter = rateLimit({
  skip: isChatRead,
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  message: { success: false, message: 'Too many requests. Please try again after a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const chatReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 900,
  message: { success: false, message: 'Too many requests. Please try again after a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const chatSendLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'You are sending messages too fast. Please wait a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many login attempts. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});
