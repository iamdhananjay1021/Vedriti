import { config, isRazorpayConfigured } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import * as gateway from './razorpayGateway.js';
import { PAYMENT_TYPES, findAcrossTypes, referenceOf } from './paymentTypes.js';
import { releaseStock, reserveStock } from './stockService.js';
import { reserveSlot } from './slotService.js';
import { takeSeat } from './samuhikSeats.js';
import { notifyPaid, notifyRefunded } from './notificationService.js';

const LINK_EXPIRY_MINUTES = 20;
const REUSE_MARGIN_MS = 2 * 60000;
export const PAYMENT_WINDOW_MINUTES = 30;

export const callbackUrl = () => `${config.publicApiUrl}${config.apiPrefix}/payments/callback`;

export const findByLinkId = (linkId) =>
  linkId ? findAcrossTypes({ $or: [{ paymentLinkIds: linkId }, { paymentLinkId: linkId }] }) : null;

const linksOf = (doc) => [...new Set([doc.paymentLinkId, ...(doc.paymentLinkIds || [])].filter(Boolean))];

const capturedPayment = (link) => link.payments?.find((p) => p.status === 'captured');

const cancelLinkQuietly = async (linkId) => {
  try {
    await gateway.cancelLink(linkId);
  } catch (error) {
    console.warn('[Payment] link could not be cancelled', linkId, error.message);
  }
};

export const closeOpenLinks = async (doc) => {
  if (!isRazorpayConfigured() || doc.paymentStatus === 'PAID') return;
  for (const linkId of linksOf(doc)) await cancelLinkQuietly(linkId);
};

const saveRefund = async (model, id, fields) => {
  const update = Object.fromEntries(Object.entries(fields).map(([key, value]) => [`refund.${key}`, value]));
  if (fields.status === 'PROCESSED') {
    update.paymentStatus = 'REFUNDED';
    update['refund.processedAt'] = new Date();
  }
  return model.findByIdAndUpdate(id, { $set: update }, { new: true });
};

const settleRefund = async (type, doc, fields) => {
  const updated = await saveRefund(PAYMENT_TYPES[type].model, doc._id, fields);
  if (fields.status === 'PROCESSED') await notifyRefunded(type, updated);
  return updated;
};

export const requestRefund = async (type, doc, reason) => {
  const { model, amountOf } = PAYMENT_TYPES[type];
  const claimed = await model.findOneAndUpdate(
    { _id: doc._id, paymentStatus: 'PAID', razorpayPaymentId: { $nin: [null, ''] }, 'refund.status': { $in: [null, '', 'FAILED'] } },
    { $set: { refund: { status: 'REQUESTED', amount: amountOf(doc), reason, requestedAt: new Date() } } },
    { new: true }
  );
  if (!claimed) return model.findById(doc._id);

  try {
    const refund = await gateway.refundPayment(claimed.razorpayPaymentId, {
      amount: Math.round(amountOf(claimed) * 100),
      notes: { type, reference: referenceOf(type, claimed), reason },
    });
    return await settleRefund(type, claimed, { id: refund.id, status: refund.status === 'processed' ? 'PROCESSED' : 'PROCESSING', error: '' });
  } catch (error) {
    console.error('[Refund] failed', referenceOf(type, claimed), error.message);
    return settleRefund(type, claimed, { status: 'FAILED', error: error.message.slice(0, 300) });
  }
};

const advance = (model, doc, from, fields) =>
  model.findOneAndUpdate({ _id: doc._id, status: from }, { $set: fields }, { new: true });

const confirmOrder = async (order) => {
  const Order = PAYMENT_TYPES.order.model;
  if (order.status === 'PLACED') {
    return (await advance(Order, order, 'PLACED', { status: 'CONFIRMED' })) || confirmOrder(await Order.findById(order._id));
  }
  if (order.status !== 'CANCELLED') return order;
  if (order.cancelledBy !== 'SYSTEM') return null;
  try {
    await reserveStock(order.items);
  } catch {
    return null;
  }
  const revived = await advance(Order, order, 'CANCELLED', { status: 'CONFIRMED', cancelReason: '', cancelledBy: '' });
  if (!revived) await releaseStock(order.items);
  return revived;
};

const confirmBooking = async (booking) => {
  const Booking = PAYMENT_TYPES.booking.model;
  if (booking.status === 'PENDING') {
    return (await advance(Booking, booking, 'PENDING', { status: 'CONFIRMED' })) || confirmBooking(await Booking.findById(booking._id));
  }
  if (booking.status !== 'CANCELLED') return booking;
  if (booking.cancelledBy !== 'SYSTEM') return null;
  try {
    await reserveSlot({ date: booking.date, startTime: booking.startTime, durationMinutes: booking.durationMinutes, bookingId: booking._id });
  } catch {
    return null;
  }
  return advance(Booking, booking, 'CANCELLED', { status: 'CONFIRMED', cancelReason: '', cancelledBy: '' });
};

const confirmSamuhik = async (booking) => {
  const SamuhikBooking = PAYMENT_TYPES.samuhik.model;
  if (booking.status === 'PENDING') {
    return (await advance(SamuhikBooking, booking, 'PENDING', { status: 'CONFIRMED' })) || confirmSamuhik(await SamuhikBooking.findById(booking._id));
  }
  if (booking.status !== 'CANCELLED') return booking;
  if (booking.cancelledBy !== 'SYSTEM' || !(await takeSeat(booking.samuhikPujaId))) return null;
  return advance(SamuhikBooking, booking, 'CANCELLED', { status: 'CONFIRMED', cancelledBy: '' });
};

const FULFIL = {
  order: confirmOrder,
  booking: confirmBooking,
  samuhik: confirmSamuhik,
  kundli: async (request) => request,
};

export const fulfilPaid = async (type, doc) => {
  const fulfilled = await FULFIL[type](doc);
  if (!fulfilled) return requestRefund(type, doc, 'Paid after the booking or order was closed');
  await notifyPaid(type, fulfilled);
  return fulfilled;
};

const refundDuplicate = async (type, doc, paymentId) => {
  const claim = await PAYMENT_TYPES[type].model.updateOne(
    { _id: doc._id, duplicatePaymentIds: { $ne: paymentId } },
    { $addToSet: { duplicatePaymentIds: paymentId } }
  );
  if (!claim.modifiedCount) return;
  try {
    await gateway.refundPayment(paymentId, { notes: { type, reference: referenceOf(type, doc), reason: 'Duplicate payment' } });
  } catch (error) {
    console.error('[Refund] duplicate payment needs a manual refund', referenceOf(type, doc), paymentId, error.message);
  }
};

export const applyPaid = async ({ linkId, paymentId, amountPaise }) => {
  const found = await findByLinkId(linkId);
  if (!found) {
    console.error('[Payment] no record for paid link', linkId, paymentId);
    return null;
  }
  const { type, doc } = found;
  const { model, amountOf } = PAYMENT_TYPES[type];
  if (amountPaise !== undefined && amountPaise < Math.round(amountOf(doc) * 100)) {
    console.error('[Payment] amount mismatch', referenceOf(type, doc), amountPaise);
    return found;
  }

  const claimed = await model.findOneAndUpdate(
    { _id: doc._id, paymentStatus: { $nin: ['PAID', 'REFUNDED'] } },
    { $set: { paymentStatus: 'PAID', paidAt: new Date(), ...(paymentId ? { razorpayPaymentId: paymentId } : {}) } },
    { new: true }
  );
  if (claimed) return { type, doc: await fulfilPaid(type, claimed) };

  const current = await model.findById(doc._id);
  if (paymentId && current.razorpayPaymentId && current.razorpayPaymentId !== paymentId) {
    await refundDuplicate(type, current, paymentId);
  }
  return { type, doc: current };
};

export const syncPayment = async (type, doc) => {
  if (['PAID', 'REFUNDED'].includes(doc.paymentStatus) || !isRazorpayConfigured()) return { doc, checked: true };
  let checked = true;
  for (const linkId of linksOf(doc)) {
    try {
      const link = await gateway.fetchLink(linkId);
      if (link.status !== 'paid') continue;
      const payment = capturedPayment(link);
      const result = await applyPaid({ linkId, paymentId: payment?.payment_id, amountPaise: link.amount_paid });
      return { doc: result.doc, checked: true };
    } catch (error) {
      console.error('[Payment] status check failed', linkId, error.message);
      checked = false;
    }
  }
  return { doc, checked };
};

export const refreshRefund = async (type, doc) => {
  if (doc.refund?.status !== 'PROCESSING' || !doc.refund.id) return doc;
  const refund = await gateway.fetchRefund(doc.refund.id);
  if (refund.status === 'processed') return settleRefund(type, doc, { status: 'PROCESSED' });
  if (refund.status === 'failed') return settleRefund(type, doc, { status: 'FAILED', error: 'Razorpay could not complete the refund' });
  return doc;
};

export const applyRefundEvent = async (refund, status) => {
  const found = await findAcrossTypes({ $or: [{ 'refund.id': refund.id }, { razorpayPaymentId: refund.payment_id }] });
  if (!found || found.doc.refund?.status === 'PROCESSED') return;
  const { type, doc } = found;
  const fullAmount = Math.round(PAYMENT_TYPES[type].amountOf(doc) * 100);
  if (doc.refund?.id !== refund.id && refund.amount < fullAmount) return;
  await settleRefund(type, doc, {
    id: refund.id,
    status,
    amount: refund.amount / 100,
    error: status === 'FAILED' ? 'Razorpay could not complete the refund' : '',
  });
};

const reusableLink = async (type, doc) => {
  const expiresAt = doc.paymentLinkExpiresAt?.getTime() || 0;
  if (!doc.paymentLinkUrl || expiresAt - Date.now() < REUSE_MARGIN_MS) return null;
  const { doc: synced, checked } = await syncPayment(type, doc);
  if (synced.paymentStatus === 'PAID') throw new AppError('Payment is already completed', 409);
  return checked ? { id: doc.paymentLinkId, url: doc.paymentLinkUrl } : null;
};

export const startPayment = async (type, doc, { customer, description }) => {
  if (!isRazorpayConfigured()) throw new AppError('Online payment is coming soon. Please choose pay later or cash on delivery.', 503);

  const open = await reusableLink(type, doc);
  if (open) return open;

  const { model, amountOf } = PAYMENT_TYPES[type];
  const reference = referenceOf(type, doc);
  const expiresAt = new Date(Date.now() + LINK_EXPIRY_MINUTES * 60000);
  let link;
  try {
    link = await gateway.createLink({
      amount: Math.round(amountOf(doc) * 100),
      currency: 'INR',
      accept_partial: false,
      reference_id: `${type}:${reference}:${Date.now().toString(36)}`.slice(0, 40),
      description: description.slice(0, 2048),
      expire_by: Math.floor(expiresAt.getTime() / 1000),
      customer: { name: customer.name || undefined, contact: customer.phone || undefined, email: customer.email || undefined },
      notify: { sms: false, email: false },
      reminder_enable: false,
      callback_url: callbackUrl(),
      callback_method: 'get',
      notes: { type, reference },
    });
  } catch (error) {
    console.error('[Payment] link could not be created', reference, error.message);
    throw new AppError('Could not start online payment. Please try again.', 502);
  }

  const previous = doc.paymentLinkId;
  const fields = {
    paymentLinkId: link.id,
    paymentLinkUrl: link.short_url,
    paymentLinkExpiresAt: expiresAt,
    paymentExpiresAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60000),
  };
  await model.updateOne({ _id: doc._id }, { $set: fields, $addToSet: { paymentLinkIds: { $each: [previous, link.id].filter(Boolean) } } });
  doc.set(fields);
  if (previous) await cancelLinkQuietly(previous);
  return { id: link.id, url: link.short_url };
};
