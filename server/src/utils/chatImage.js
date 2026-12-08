import crypto from 'crypto';
import { config } from '../config/env.js';

const DAY = 24 * 60 * 60;

const sign = (id, expires) => crypto.createHmac('sha256', config.jwtSecret).update(`chat-image:${id}:${expires}`).digest('hex');

export const chatImageUrl = (id) => {
  const expires = (Math.floor(Date.now() / 1000 / DAY) + 2) * DAY;
  return `${config.publicApiUrl}${config.apiPrefix}/chat-images/${id}?e=${expires}&s=${sign(id, expires)}`;
};

export const isValidChatImageRequest = (id, expires, signature) => {
  if (!Number.isInteger(expires) || expires < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(id, expires));
  const given = Buffer.from(String(signature || ''));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
};
