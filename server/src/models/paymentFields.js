import mongoose from 'mongoose';

export const REFUND_STATUS = ['', 'REQUESTED', 'PROCESSING', 'PROCESSED', 'FAILED'];

const RefundSchema = new mongoose.Schema(
  {
    status: { type: String, enum: REFUND_STATUS, default: '' },
    id: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    reason: { type: String, default: '' },
    error: { type: String, default: '' },
    requestedAt: { type: Date },
    processedAt: { type: Date },
  },
  { _id: false }
);

export const paymentFields = {
  paymentLinkId: { type: String },
  paymentLinkUrl: { type: String },
  paymentLinkIds: { type: [String], index: true, default: undefined },
  paymentLinkExpiresAt: { type: Date },
  paymentExpiresAt: { type: Date, index: true },
  razorpayPaymentId: { type: String },
  duplicatePaymentIds: { type: [String], default: undefined },
  paidAt: { type: Date },
  refund: { type: RefundSchema, default: () => ({}) },
};
