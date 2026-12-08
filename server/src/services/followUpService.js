import { isResendConfigured } from '../config/env.js';
import { Automation, Event, FollowUp, INTEREST_EVENTS } from '../models/Growth.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Puja } from '../models/Puja.js';
import { Order } from '../models/Order.js';
import { Booking } from '../models/Booking.js';
import { Notification } from '../models/Broadcast.js';
import { renderEmail, sendMail, unsubscribeUrl } from './broadcastService.js';
import { sendPush } from './pushService.js';
import { isWhatsAppConfigured, sendWhatsAppTemplate } from './whatsappService.js';
import { normalizePhone } from '../utils/ids.js';
import { nowInIst } from '../utils/time.js';

const TICK_MS = Number(process.env.FOLLOWUP_TICK_MS) || 5 * 60 * 1000;
const LOOKBACK_MS = 48 * 60 * 60 * 1000;
const BATCH = 100;

const siteUrl = () => (process.env.WEBSITE_URL || 'https://vedrit.in').replace(/\/+$/, '');

export const itemLink = (followUp, channel, step) =>
  `${siteUrl()}/${followUp.itemType === 'puja' ? 'pujas' : 'store'}/${followUp.itemSlug}?utm_source=${channel}&utm_medium=followup&utm_campaign=step${step + 1}&fu=${followUp._id}`;

export const getAutomation = () => Automation.findOneAndUpdate({ key: 'followup' }, { $setOnInsert: { key: 'followup' } }, { upsert: true, new: true });

const findItem = (itemType, slug) => (itemType === 'puja' ? Puja : Product).findOne({ slug, isActive: { $ne: false } }).select('name slug').lean();

const hasConverted = async (userId, itemType, item, since) => {
  const filter = { user: userId, createdAt: { $gte: since }, status: { $ne: 'CANCELLED' } };
  if (itemType === 'puja') return Boolean(await Booking.exists({ ...filter, puja: item._id }));
  return Boolean(await Order.exists({ ...filter, 'items.product': item._id }));
};

const isQuiet = (automation) => {
  const { quietFromHour: from, quietToHour: to } = automation;
  if (from === to) return false;
  const hour = Math.floor(nowInIst().minutes / 60);
  return from > to ? hour >= from || hour < to : hour >= from && hour < to;
};

const fill = (text, vars) => text.replace(/\{\{\s*(name|item)\s*\}\}/g, (_, key) => vars[key]);

export const enrol = async (automation, now = new Date()) => {
  const firstDelay = automation.steps[0].delayMinutes * 60000;
  const from = new Date(Math.max(now.getTime() - LOOKBACK_MS, automation.enabledAt?.getTime() ?? now.getTime()));
  const until = new Date(now.getTime() - firstDelay);
  if (until <= from) return 0;
  const interests = await Event.aggregate([
    { $match: { type: { $in: INTEREST_EVENTS }, user: { $ne: null }, itemSlug: { $ne: '' }, createdAt: { $gte: from } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$user', itemType: { $first: '$itemType' }, itemSlug: { $first: '$itemSlug' }, at: { $first: '$createdAt' } } },
    { $match: { at: { $lte: until } } },
    { $limit: 1000 },
  ]);
  let created = 0;
  const cooldown = new Date(now.getTime() - automation.cooldownDays * 86400000);
  for (const interest of interests) {
    const recent = await FollowUp.exists({ user: interest._id, $or: [{ status: 'active' }, { createdAt: { $gte: cooldown } }] });
    if (recent) continue;
    const user = await User.findById(interest._id).select('isBlocked marketingOptOut').lean();
    if (!user || user.isBlocked || user.marketingOptOut) continue;
    const item = await findItem(interest.itemType, interest.itemSlug);
    if (!item || (await hasConverted(interest._id, interest.itemType, item, interest.at))) continue;
    try {
      await FollowUp.create({ user: interest._id, itemType: interest.itemType, itemSlug: interest.itemSlug, itemName: item.name, interestAt: interest.at, nextAt: now });
      created += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  return created;
};

const deliver = async (channel, { user, followUp, step, title, message }) => {
  const link = itemLink(followUp, channel, followUp.step);
  if (channel === 'push') {
    await Notification.create({ user: user._id, type: 'REMINDER', title, body: message, ctaLabel: 'View', ctaUrl: link });
    if (!user.pushTokens?.length) return { status: 'skipped', note: 'No device for push, saved in app inbox' };
    await sendPush(user._id, { title, body: message, data: { type: 'item', itemType: followUp.itemType, slug: followUp.itemSlug, followUpId: followUp._id.toString() } });
    return { status: 'sent' };
  }
  if (channel === 'email') {
    if (!user.email) return { status: 'skipped', note: 'No email address' };
    if (!isResendConfigured() && process.env.NODE_ENV === 'production') return { status: 'skipped', note: 'Email provider not set up' };
    const unsubscribe = unsubscribeUrl(user._id);
    const mail = renderEmail({ subject: title, name: title, body: step.message.replace(/\{\{\s*item\s*\}\}/g, followUp.itemName).replace(/^\{\{\s*name\s*\}\},?\s*/, ''), ctaLabel: 'View on VedRit', ctaUrl: link }, user, unsubscribe);
    const result = await sendMail({ to: user.email, ...mail, headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
    return result.ok ? { status: 'sent' } : { status: 'failed', note: result.error };
  }
  if (!user.whatsappOptIn) return { status: 'skipped', note: 'User has not allowed WhatsApp' };
  const phone = normalizePhone(user.phone);
  if (!phone) return { status: 'skipped', note: 'No mobile number' };
  if (!isWhatsAppConfigured()) return { status: 'skipped', note: 'WhatsApp Business API not set up' };
  await sendWhatsAppTemplate(phone, [(user.name || 'Devotee').split(/\s+/)[0], followUp.itemName, link]);
  return { status: 'sent' };
};

export const processDue = async (automation, now = new Date()) => {
  if (isQuiet(automation)) return 0;
  const due = await FollowUp.find({ status: 'active', nextAt: { $lte: now } }).limit(BATCH);
  let processed = 0;
  for (const found of due) {
    const followUp = await FollowUp.findOneAndUpdate({ _id: found._id, status: 'active', step: found.step, nextAt: found.nextAt }, { nextAt: new Date(now.getTime() + 15 * 60000) }, { new: true });
    if (!followUp) continue;
    const user = await User.findById(followUp.user).select('+pushTokens name email phone city isBlocked marketingOptOut whatsappOptIn');
    const item = await findItem(followUp.itemType, followUp.itemSlug);
    const step = automation.steps[followUp.step];
    if (!user || user.isBlocked || user.marketingOptOut || !item) {
      followUp.status = 'stopped';
    } else if (await hasConverted(user._id, followUp.itemType, item, followUp.interestAt)) {
      followUp.status = 'converted';
    } else if (!step) {
      followUp.status = 'finished';
    } else {
      const vars = { name: (user.name || 'Devotee').split(/\s+/)[0], item: followUp.itemName };
      const title = fill(step.title, vars);
      const message = fill(step.message, vars);
      for (const channel of step.channels) {
        let result;
        try {
          result = await deliver(channel, { user, followUp, step, title, message });
        } catch (error) {
          result = { status: 'failed', note: error.message };
        }
        followUp.sent.push({ step: followUp.step, channel, ...result });
      }
      const next = automation.steps[followUp.step + 1];
      followUp.step += 1;
      if (next) followUp.nextAt = new Date(now.getTime() + Math.max(next.delayMinutes - step.delayMinutes, 60) * 60000);
      else followUp.status = 'finished';
    }
    await followUp.save();
    processed += 1;
  }
  return processed;
};

export const runFollowUps = async () => {
  try {
    const automation = await getAutomation();
    if (!automation.enabled || !automation.steps.length) return;
    await enrol(automation);
    await processDue(automation);
  } catch (error) {
    console.error('[FollowUp] failed', error);
  }
};

export const startFollowUpWorker = () => setInterval(runFollowUps, TICK_MS);
