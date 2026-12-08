import { User } from '../models/User.js';
import { PAYMENT_TYPES, ownerOf, referenceOf } from './paymentTypes.js';
import { queueEmail } from './mailService.js';
import { orderEmail, receiptEmail, refundEmail } from './mailTemplates.js';
import { sendPush } from './pushService.js';

const PUSH_TITLES = {
  PLACED: 'Your order is placed',
  CONFIRMED: 'Your order is confirmed',
  SHIPPED: 'Your order is on the way',
  DELIVERED: 'Your order was delivered',
  CANCELLED: 'Your order was cancelled',
};

const emailUser = async (userId, { kind, reference, content }) => {
  const user = await User.findById(userId).select('email');
  if (!user?.email) return;
  await queueEmail({ user: userId, to: user.email, kind, reference, dedupeKey: `${kind}:${reference}`, ...content });
};

const quietly = (task) => async (...args) => {
  try {
    await task(...args);
  } catch (error) {
    console.error('[Notify] failed', error.message);
  }
};

export const notifyOrder = quietly(async (order, event) => {
  await emailUser(order.user, { kind: `ORDER_${event}`, reference: order.orderId, content: orderEmail(order, event) });
  sendPush(order.user, { title: PUSH_TITLES[event], body: `Order #${order.orderId}`, data: { type: 'order' } });
});

export const notifyPaid = quietly(async (type, doc) => {
  if (type === 'order') return notifyOrder(doc, 'CONFIRMED');
  const { amountOf, titleOf } = PAYMENT_TYPES[type];
  await emailUser(ownerOf(type, doc), {
    kind: 'PAYMENT_RECEIVED',
    reference: referenceOf(type, doc),
    content: receiptEmail({ title: titleOf(doc), amount: amountOf(doc), paymentId: doc.razorpayPaymentId }),
  });
});

export const notifyRefunded = quietly(async (type, doc) => {
  const { titleOf } = PAYMENT_TYPES[type];
  await emailUser(ownerOf(type, doc), {
    kind: 'REFUND_PROCESSED',
    reference: referenceOf(type, doc),
    content: refundEmail({ title: titleOf(doc), amount: doc.refund.amount, refundId: doc.refund.id }),
  });
});
