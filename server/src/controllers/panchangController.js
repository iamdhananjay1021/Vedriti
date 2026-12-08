import { getSettings } from '../models/Settings.js';
import { todaysPanchang } from '../services/panchangService.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

export const getTodaysPanchang = asyncHandler(async (req, res) => {
  res.json({ success: true, data: todaysPanchang(await getSettings()) });
});
