import mongoose from 'mongoose';

const { Schema } = mongoose;

const PanditThreadSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    lastText: { type: String, default: '' },
    lastSender: { type: String, enum: ['USER', 'PANDIT'], default: 'USER' },
    lastAt: { type: Date, default: Date.now, index: true },
    unreadForPandit: { type: Number, default: 0 },
    unreadForUser: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const PanditMessageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: String, enum: ['USER', 'PANDIT'], required: true },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    image: { type: Schema.Types.ObjectId, ref: 'ChatImage', default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PanditMessageSchema.index({ user: 1, createdAt: -1 });

const ChatImageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

export const ChatImage = mongoose.models.ChatImage || mongoose.model('ChatImage', ChatImageSchema);
export const PanditThread = mongoose.models.PanditThread || mongoose.model('PanditThread', PanditThreadSchema);
export const PanditMessage = mongoose.models.PanditMessage || mongoose.model('PanditMessage', PanditMessageSchema);
