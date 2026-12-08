import mongoose from 'mongoose';

const { Schema } = mongoose;

export const EMAIL_STATUS = ['QUEUED', 'SENDING', 'SENT', 'DELAYED', 'DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'COMPLAINED', 'FAILED'];

const EmailLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    to: { type: String, required: true, lowercase: true, trim: true },
    kind: { type: String, required: true },
    reference: { type: String, required: true, index: true },
    dedupeKey: { type: String, required: true, unique: true },
    subject: { type: String, required: true },
    html: { type: String, required: true },
    text: { type: String, required: true },
    status: { type: String, enum: EMAIL_STATUS, default: 'QUEUED', index: true },
    providerId: { type: String, index: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    error: { type: String, default: '' },
    events: {
      type: [new Schema({ type: { type: String }, at: { type: Date }, detail: { type: String, default: '' } }, { _id: false })],
      default: [],
    },
    sentAt: { type: Date },
    deliveredAt: { type: Date },
    openedAt: { type: Date },
    clickedAt: { type: Date },
  },
  { timestamps: true }
);

EmailLogSchema.index({ createdAt: -1 });

export const EmailLog = mongoose.models.EmailLog || mongoose.model('EmailLog', EmailLogSchema);
