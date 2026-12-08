import crypto from 'crypto';
import { config, isResendConfigured } from '../config/env.js';
import { EmailLog } from '../models/EmailLog.js';

const MAX_ATTEMPTS = 5;
const STUCK_AFTER_MS = 10 * 60000;
const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

const EVENT_STATUS = {
  'email.sent': 'SENT',
  'email.delivery_delayed': 'DELAYED',
  'email.delivered': 'DELIVERED',
  'email.opened': 'OPENED',
  'email.clicked': 'CLICKED',
  'email.bounced': 'BOUNCED',
  'email.complained': 'COMPLAINED',
  'email.failed': 'FAILED',
};

const RANK = { QUEUED: 0, SENDING: 1, SENT: 2, DELAYED: 3, DELIVERED: 4, OPENED: 5, CLICKED: 6, FAILED: 7, BOUNCED: 7, COMPLAINED: 8 };

const TIME_FIELD = { DELIVERED: 'deliveredAt', OPENED: 'openedAt', CLICKED: 'clickedAt' };

const post = async (log) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': log.id,
    },
    body: JSON.stringify({ from: config.emailFrom, to: [log.to], subject: log.subject, html: log.html, text: log.text }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message || `Resend error ${res.status}`);
  return body.id;
};

export const deliver = async (logId) => {
  const log = await EmailLog.findOneAndUpdate({ _id: logId, status: 'QUEUED' }, { $set: { status: 'SENDING' } }, { new: true });
  if (!log) return;
  try {
    if (!isResendConfigured()) throw new Error('Email provider is not configured');
    const providerId = await post(log);
    log.set({ status: 'SENT', providerId, sentAt: new Date(), error: '' });
  } catch (error) {
    log.attempts += 1;
    log.set({
      status: log.attempts >= MAX_ATTEMPTS ? 'FAILED' : 'QUEUED',
      error: error.message.slice(0, 300),
      nextAttemptAt: new Date(Date.now() + 2 ** log.attempts * 60000),
    });
    console.error('[Mail] send failed', log.kind, log.reference, error.message);
  }
  await log.save();
};

export const queueEmail = async (email) => {
  try {
    const log = await EmailLog.create(email);
    deliver(log._id).catch((error) => console.error('[Mail] delivery crashed', error.message));
    return log;
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
};

export const retryDueEmails = async () => {
  await EmailLog.updateMany({ status: 'SENDING', updatedAt: { $lt: new Date(Date.now() - STUCK_AFTER_MS) } }, { $set: { status: 'QUEUED' } });
  const due = await EmailLog.find({ status: 'QUEUED', nextAttemptAt: { $lte: new Date() } }).select('_id').limit(50);
  for (const { _id } of due) await deliver(_id);
};

export const resendEmail = async (log) =>
  queueEmail({
    user: log.user,
    to: log.to,
    kind: log.kind,
    reference: log.reference,
    dedupeKey: `${log.dedupeKey}:resend:${Date.now()}`,
    subject: log.subject,
    html: log.html,
    text: log.text,
  });

export const verifyResendSignature = (headers, rawBody) => {
  const secret = config.resendWebhookSecret;
  const id = headers['svix-id'];
  const timestamp = headers['svix-timestamp'];
  const signatures = String(headers['svix-signature'] || '');
  if (!secret || !id || !timestamp || !signatures || !rawBody) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = Buffer.from(crypto.createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64'));
  return signatures.split(' ').some((entry) => {
    const received = Buffer.from(entry.split(',')[1] || '');
    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
  });
};

export const applyEmailEvent = async ({ type, created_at: createdAt, data }) => {
  const status = EVENT_STATUS[type];
  if (!status || !data?.email_id) return;
  const at = createdAt ? new Date(createdAt) : new Date();
  const detail = String(data.bounce?.message || data.click?.link || '').slice(0, 300);

  await EmailLog.updateOne(
    { providerId: data.email_id, events: { $not: { $elemMatch: { type, at } } } },
    { $push: { events: { $each: [{ type, at, detail }], $slice: -30 } } }
  );
  const lower = Object.keys(RANK).filter((name) => RANK[name] < RANK[status]);
  await EmailLog.updateOne({ providerId: data.email_id, status: { $in: lower } }, { $set: { status } });
  if (TIME_FIELD[status]) {
    await EmailLog.updateOne({ providerId: data.email_id, [TIME_FIELD[status]]: null }, { $set: { [TIME_FIELD[status]]: at } });
  }
};
