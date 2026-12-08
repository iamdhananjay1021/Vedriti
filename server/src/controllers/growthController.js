import { z } from 'zod';
import mongoose from 'mongoose';
import { isResendConfigured } from '../config/env.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { Automation, CHANNELS, Event, EVENT_TYPES, FollowUp } from '../models/Growth.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Puja } from '../models/Puja.js';
import { getAutomation } from '../services/followUpService.js';
import { isWhatsAppConfigured } from '../services/whatsappService.js';

const text = (max) => z.string().trim().max(max).default('');
const visitorId = z.string().regex(/^[A-Za-z0-9-]{8,64}$/);
const attribution = { source: text(60), medium: text(60), campaign: text(80), referrer: text(200) };

const EventInput = z.object({
  type: z.enum(EVENT_TYPES),
  itemType: z.enum(['product', 'puja', '']).default(''),
  itemSlug: z.string().regex(/^[a-z0-9-]{0,100}$/).default(''),
  page: text(200),
  followUpId: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  ...attribution,
});

export const WebEventsSchema = z.object({ visitorId, events: z.array(EventInput).min(1).max(20) });
export const AppEventsSchema = z.object({ visitorId: visitorId.optional(), events: z.array(EventInput).min(1).max(20) });
export const AttributionSchema = z.object({ visitorId: visitorId.optional(), ...attribution });
export const PreferencesSchema = z.object({ offers: z.boolean().optional(), whatsapp: z.boolean().optional() });

const store = async (events, base) => {
  await Event.insertMany(
    events.map(({ followUpId, ...event }) => ({ ...event, source: event.source || 'direct', ...base }))
  );
  const clicked = events.map((e) => e.followUpId).filter(Boolean);
  if (clicked.length) await FollowUp.updateMany({ _id: { $in: clicked }, clickedAt: null }, { clickedAt: new Date() });
};

export const trackWeb = asyncHandler(async (req, res) => {
  const { visitorId: id, events } = req.body;
  const known = await Event.findOne({ visitorId: id, user: { $ne: null } }).sort({ createdAt: -1 }).select('user').lean();
  await store(events, { visitorId: id, user: known?.user ?? null, platform: 'web' });
  res.status(202).json({ success: true });
});

export const trackApp = asyncHandler(async (req, res) => {
  const { visitorId: id = '', events } = req.body;
  await store(events, { visitorId: id, user: req.userId, platform: 'app' });
  res.status(202).json({ success: true });
});

export const saveAttribution = asyncHandler(async (req, res) => {
  const { visitorId: id, source, medium, campaign, referrer } = req.body;
  if (id) await Event.updateMany({ visitorId: id, user: null }, { user: req.userId });
  if (source) {
    await User.updateOne(
      { _id: req.userId, 'acquisition.source': { $in: [null, ''] } },
      { acquisition: { source, medium, campaign, referrer, at: new Date() } }
    );
  }
  res.json({ success: true });
});

const preferences = (user) => ({ offers: !user.marketingOptOut, whatsapp: Boolean(user.whatsappOptIn) });

export const getPreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select('marketingOptOut whatsappOptIn').lean();
  res.json({ success: true, data: preferences(user) });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.offers !== undefined) update.marketingOptOut = !req.body.offers;
  if (req.body.whatsapp !== undefined) update.whatsappOptIn = req.body.whatsapp;
  const user = await User.findByIdAndUpdate(req.userId, update, { new: true }).select('marketingOptOut whatsappOptIn').lean();
  if (user.marketingOptOut) await FollowUp.updateMany({ user: req.userId, status: 'active' }, { status: 'stopped' });
  res.json({ success: true, data: preferences(user) });
});

const AutomationStep = z.object({
  delayMinutes: z.coerce.number().int().min(15).max(30 * 24 * 60),
  channels: z.array(z.enum(CHANNELS)).min(1),
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(600),
});

export const AutomationSchema = z.object({
  enabled: z.boolean(),
  cooldownDays: z.coerce.number().int().min(1).max(90),
  quietFromHour: z.coerce.number().int().min(0).max(23),
  quietToHour: z.coerce.number().int().min(0).max(23),
  steps: z
    .array(AutomationStep)
    .min(1)
    .max(5)
    .refine((steps) => steps.every((s, i) => i === 0 || s.delayMinutes > steps[i - 1].delayMinutes), 'Each step must be later than the one before it'),
});

const automationView = (automation) => ({
  enabled: automation.enabled,
  cooldownDays: automation.cooldownDays,
  quietFromHour: automation.quietFromHour,
  quietToHour: automation.quietToHour,
  steps: automation.steps.map((s) => ({ delayMinutes: s.delayMinutes, channels: s.channels, title: s.title, message: s.message })),
  providers: { push: true, email: isResendConfigured(), whatsapp: isWhatsAppConfigured() },
});

export const readAutomation = asyncHandler(async (req, res) => {
  res.json({ success: true, data: automationView(await getAutomation()) });
});

export const updateAutomation = asyncHandler(async (req, res) => {
  const current = await getAutomation();
  const enabledAt = req.body.enabled ? (current.enabled ? current.enabledAt : new Date()) : null;
  const updated = await Automation.findByIdAndUpdate(current._id, { ...req.body, enabledAt }, { new: true });
  if (!updated.enabled) await FollowUp.updateMany({ status: 'active' }, { status: 'stopped' });
  res.json({ success: true, data: automationView(updated) });
});

const count = (type) => ({ $sum: { $cond: [{ $eq: ['$type', type] }, 1, 0] } });
const visitorKey = { $ifNull: ['$user', '$visitorId'] };

export const getGrowth = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 180);
  const since = new Date(Date.now() - days * 86400000);
  const match = { $match: { createdAt: { $gte: since } } };

  const [totals, sources, items, journeys, followUps] = await Promise.all([
    Event.aggregate([
      match,
      {
        $group: {
          _id: null,
          people: { $addToSet: visitorKey },
          productViews: count('product_view'),
          pujaViews: count('puja_view'),
          openApp: count('open_app'),
          playClicks: count('play_click'),
          whatsappClicks: count('whatsapp_click'),
          addToCart: count('add_to_cart'),
        },
      },
    ]),
    Event.aggregate([
      match,
      { $sort: { createdAt: 1 } },
      { $group: { _id: visitorKey, source: { $first: '$source' }, interested: { $max: { $cond: [{ $ne: ['$itemSlug', ''] }, 1, 0] } }, signedIn: { $max: { $cond: [{ $ifNull: ['$user', false] }, 1, 0] } } } },
      { $group: { _id: '$source', people: { $sum: 1 }, interested: { $sum: '$interested' }, signedIn: { $sum: '$signedIn' } } },
      { $sort: { people: -1 } },
      { $limit: 20 },
    ]),
    Event.aggregate([
      match,
      { $match: { itemSlug: { $ne: '' } } },
      {
        $group: {
          _id: { type: '$itemType', slug: '$itemSlug' },
          people: { $addToSet: visitorKey },
          users: { $addToSet: '$user' },
          views: { $sum: { $cond: [{ $in: ['$type', ['product_view', 'puja_view']] }, 1, 0] } },
          addToCart: count('add_to_cart'),
          openApp: count('open_app'),
          whatsapp: count('whatsapp_click'),
        },
      },
      { $sort: { views: -1 } },
      { $limit: 30 },
    ]),
    Event.find({ createdAt: { $gte: since }, itemSlug: { $ne: '' } }).sort({ createdAt: -1 }).limit(40).populate('user', 'name phone email').lean(),
    FollowUp.find().sort({ updatedAt: -1 }).limit(40).populate('user', 'name phone email').lean(),
  ]);

  const [products, pujas] = await Promise.all([Product.find().select('slug name').lean(), Puja.find().select('slug name').lean()]);
  const names = new Map([...products.map((p) => [`product:${p.slug}`, p]), ...pujas.map((p) => [`puja:${p.slug}`, p])]);
  const nameOf = (type, slug) => names.get(`${type}:${slug}`)?.name || slug;

  const { Order } = await import('../models/Order.js');
  const { Booking } = await import('../models/Booking.js');
  const topItems = await Promise.all(
    items.map(async (item) => {
      const found = names.get(`${item._id.type}:${item._id.slug}`);
      const users = item.users.filter((u) => u && mongoose.isValidObjectId(u));
      let bought = 0;
      if (found && users.length) {
        const filter = { user: { $in: users }, createdAt: { $gte: since }, status: { $ne: 'CANCELLED' } };
        const ids = item._id.type === 'puja' ? await Booking.distinct('user', { ...filter, puja: found._id }) : await Order.distinct('user', { ...filter, 'items.product': found._id });
        bought = ids.length;
      }
      return {
        type: item._id.type,
        slug: item._id.slug,
        name: nameOf(item._id.type, item._id.slug),
        people: item.people.length,
        views: item.views,
        addToCart: item.addToCart,
        openApp: item.openApp,
        whatsapp: item.whatsapp,
        bought,
        left: Math.max(item.people.length - bought, 0),
      };
    })
  );

  const person = (user) => (user ? { name: user.name || '', contact: user.phone || user.email || '' } : null);
  const total = totals[0];

  res.json({
    success: true,
    data: {
      days,
      totals: {
        people: total?.people.length ?? 0,
        productViews: total?.productViews ?? 0,
        pujaViews: total?.pujaViews ?? 0,
        openApp: total?.openApp ?? 0,
        playClicks: total?.playClicks ?? 0,
        whatsappClicks: total?.whatsappClicks ?? 0,
        addToCart: total?.addToCart ?? 0,
      },
      sources: sources.map((s) => ({ source: s._id || 'direct', people: s.people, interested: s.interested, signedIn: s.signedIn })),
      items: topItems,
      activity: journeys.map((e) => ({ id: e._id, at: e.createdAt, type: e.type, item: nameOf(e.itemType, e.itemSlug), platform: e.platform, source: e.source, user: person(e.user) })),
      followUps: followUps.map((f) => ({
        id: f._id,
        user: person(f.user),
        item: f.itemName,
        status: f.status,
        nextAt: f.status === 'active' ? f.nextAt : null,
        clickedAt: f.clickedAt,
        sent: f.sent.map((s) => ({ channel: s.channel, status: s.status, note: s.note, at: s.at })),
      })),
    },
  });
});
