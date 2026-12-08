import mongoose from 'mongoose';

const { Schema } = mongoose;

export const EVENT_TYPES = ['page_view', 'product_view', 'puja_view', 'add_to_cart', 'open_app', 'play_click', 'whatsapp_click', 'call_click', 'link_open'];
export const INTEREST_EVENTS = ['product_view', 'puja_view', 'add_to_cart', 'open_app', 'whatsapp_click'];
export const CHANNELS = ['push', 'email', 'whatsapp'];

const EventSchema = new Schema(
  {
    visitorId: { type: String, default: '' },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, enum: EVENT_TYPES, required: true },
    itemType: { type: String, enum: ['product', 'puja', ''], default: '' },
    itemSlug: { type: String, default: '' },
    platform: { type: String, enum: ['web', 'app'], required: true },
    source: { type: String, default: 'direct' },
    medium: { type: String, default: '' },
    campaign: { type: String, default: '' },
    referrer: { type: String, default: '' },
    page: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
EventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });
EventSchema.index({ user: 1, createdAt: -1 });
EventSchema.index({ visitorId: 1, createdAt: -1 });
EventSchema.index({ type: 1, createdAt: -1 });

const SentSchema = new Schema(
  { step: Number, channel: String, status: { type: String, enum: ['sent', 'skipped', 'failed'] }, note: { type: String, default: '' }, at: { type: Date, default: Date.now } },
  { _id: false }
);

const FollowUpSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    itemType: { type: String, enum: ['product', 'puja'], required: true },
    itemSlug: { type: String, required: true },
    itemName: { type: String, required: true },
    interestAt: { type: Date, required: true },
    step: { type: Number, default: 0 },
    nextAt: { type: Date, required: true },
    status: { type: String, enum: ['active', 'finished', 'converted', 'stopped'], default: 'active' },
    sent: { type: [SentSchema], default: [] },
    clickedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
FollowUpSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
FollowUpSchema.index({ status: 1, nextAt: 1 });
FollowUpSchema.index({ createdAt: -1 });

const StepSchema = new Schema(
  {
    delayMinutes: { type: Number, required: true },
    channels: { type: [String], enum: CHANNELS, default: ['push'] },
    title: { type: String, required: true },
    message: { type: String, required: true },
  },
  { _id: false }
);

export const DEFAULT_STEPS = [
  { delayMinutes: 60, channels: ['push'], title: '{{item}}', message: '{{name}}, {{item}} is waiting for you.' },
  { delayMinutes: 24 * 60, channels: ['push', 'email'], title: 'Still thinking about {{item}}?', message: '{{name}}, you can complete your order or booking for {{item}} here.' },
  { delayMinutes: 72 * 60, channels: ['email', 'whatsapp'], title: '{{item}} on VedRit', message: '{{name}}, if you have a question about {{item}}, Pandit Ji is happy to help.' },
];

const AutomationSchema = new Schema(
  {
    key: { type: String, default: 'followup', unique: true },
    enabled: { type: Boolean, default: false },
    enabledAt: { type: Date, default: null },
    cooldownDays: { type: Number, default: 7 },
    quietFromHour: { type: Number, default: 21 },
    quietToHour: { type: Number, default: 9 },
    steps: { type: [StepSchema], default: () => DEFAULT_STEPS },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model('Event', EventSchema);
export const FollowUp = mongoose.models.FollowUp || mongoose.model('FollowUp', FollowUpSchema);
export const Automation = mongoose.models.Automation || mongoose.model('Automation', AutomationSchema);
