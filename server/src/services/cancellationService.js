import { Order } from '../models/Order.js';
import { Booking } from '../models/Booking.js';
import { SamuhikBooking } from '../models/SamuhikBooking.js';
import { AppError } from '../middlewares/errorHandler.js';
import { closeOpenLinks, requestRefund } from './paymentService.js';
import { releaseStock } from './stockService.js';
import { releaseSlot } from './slotService.js';
import { freeSeat } from './samuhikSeats.js';
import { notifyOrder } from './notificationService.js';

const close = async (model, id, allowed, fields, extraFilter = {}) =>
  model.findOneAndUpdate({ _id: id, status: { $in: allowed }, ...extraFilter }, { $set: { status: 'CANCELLED', ...fields } }, { new: true });

const settlePayment = async (type, doc, reason) => {
  await closeOpenLinks(doc);
  return doc.paymentStatus === 'PAID' ? requestRefund(type, doc, reason) : doc;
};

export const cancelOrder = async (order, { by, reason, allowed = ['PLACED', 'CONFIRMED'], filter }) => {
  const cancelled = await close(Order, order._id, allowed, { cancelledBy: by, cancelReason: reason }, filter);
  if (!cancelled) throw new AppError('This order can no longer be cancelled', 409);
  await releaseStock(cancelled.items);
  const settled = await settlePayment('order', cancelled, reason);
  if (!(by === 'SYSTEM' && settled.paymentStatus === 'PENDING')) await notifyOrder(settled, 'CANCELLED');
  return settled;
};

export const cancelBooking = async (booking, { by, reason, filter }) => {
  const cancelled = await close(Booking, booking._id, ['PENDING', 'CONFIRMED'], { cancelledBy: by, cancelReason: reason }, filter);
  if (!cancelled) throw new AppError('This booking can no longer be cancelled', 409);
  await releaseSlot(cancelled._id);
  return settlePayment('booking', cancelled, reason);
};

export const cancelSamuhik = async (booking, { by, reason, filter }) => {
  const cancelled = await close(SamuhikBooking, booking._id, ['PENDING', 'CONFIRMED'], { cancelledBy: by }, filter);
  if (!cancelled) throw new AppError('This sankalp can no longer be cancelled', 409);
  await freeSeat(cancelled.samuhikPujaId);
  return settlePayment('samuhik', cancelled, reason);
};
