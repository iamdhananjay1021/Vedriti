import { z } from 'zod';
import { User } from '../models/User.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { isPushToken } from '../services/pushService.js';

const MAX_DEVICES = 5;

export const PushTokenSchema = z.object({
  token: z.string().trim().refine(isPushToken, 'Invalid notification token'),
});

export const savePushToken = asyncHandler(async (req, res) => {
  const { token } = req.body;
  await User.updateMany({ pushTokens: token }, { $pull: { pushTokens: token } });
  await User.updateOne({ _id: req.userId }, { $push: { pushTokens: { $each: [token], $slice: -MAX_DEVICES } } });
  res.json({ success: true, data: { saved: true } });
});

export const removePushToken = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.userId }, { $pull: { pushTokens: req.body.token } });
  res.json({ success: true, data: { removed: true } });
});
