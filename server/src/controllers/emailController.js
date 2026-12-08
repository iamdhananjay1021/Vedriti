import mongoose from 'mongoose';
import { EmailLog, EMAIL_STATUS } from '../models/EmailLog.js';
import { config, isResendConfigured } from '../config/env.js';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';
import { applyEmailEvent, resendEmail, verifyResendSignature } from '../services/mailService.js';

const LIST_FIELDS = 'to kind reference subject status error events attempts sentAt deliveredAt openedAt clickedAt createdAt';

export const emailWebhook = asyncHandler(async (req, res) => {
  if (!verifyResendSignature(req.headers, req.rawBody)) {
    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }
  await applyEmailEvent(req.body);
  res.json({ success: true });
});

export const listEmails = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = {};
  if (EMAIL_STATUS.includes(req.query.status)) filter.status = req.query.status;
  const search = String(req.query.search || '').trim().slice(0, 60);
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ to: regex }, { reference: regex }];
  }
  if (req.query.reference) filter.reference = String(req.query.reference).slice(0, 40);

  const [items, total, counts] = await Promise.all([
    EmailLog.find(filter).select(LIST_FIELDS).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    EmailLog.countDocuments(filter),
    EmailLog.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    success: true,
    data: {
      items,
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
      sending: isResendConfigured(),
      tracking: Boolean(config.resendWebhookSecret),
    },
  });
});

export const resendLoggedEmail = asyncHandler(async (req, res) => {
  const log = mongoose.isValidObjectId(req.params.id) ? await EmailLog.findById(req.params.id) : null;
  if (!log) throw new AppError('Email not found', 404);
  await resendEmail(log);
  res.json({ success: true, data: { queued: true } });
});
