import { Booking } from '../models/Booking.js';
import { Order } from '../models/Order.js';
import { KundliRequest } from '../models/KundliRequest.js';
import { SamuhikBooking } from '../models/SamuhikBooking.js';

export const PAYMENT_TYPES = {
  order: {
    model: Order,
    idField: 'orderId',
    userField: 'user',
    amountOf: (doc) => doc.totalAmount,
    titleOf: (doc) => `Order #${doc.orderId}`,
    closedStatuses: ['CANCELLED', 'DELIVERED'],
  },
  booking: {
    model: Booking,
    idField: 'bookingId',
    userField: 'user',
    amountOf: (doc) => doc.amount,
    titleOf: (doc) => `${doc.title} (#${doc.bookingId})`,
    closedStatuses: ['CANCELLED', 'COMPLETED'],
  },
  kundli: {
    model: KundliRequest,
    idField: 'requestId',
    userField: 'user',
    amountOf: (doc) => doc.amount,
    titleOf: (doc) => `Kundli request #${doc.requestId}`,
    closedStatuses: ['CLOSED'],
  },
  samuhik: {
    model: SamuhikBooking,
    idField: 'bookingId',
    userField: 'userId',
    amountOf: (doc) => doc.amount,
    titleOf: (doc) => `${doc.tierName} sankalp (#${doc.bookingId})`,
    closedStatuses: ['CANCELLED', 'COMPLETED'],
  },
};

export const referenceOf = (type, doc) => doc[PAYMENT_TYPES[type].idField];
export const ownerOf = (type, doc) => doc[PAYMENT_TYPES[type].userField];

export const findAcrossTypes = async (filter) => {
  for (const [type, { model }] of Object.entries(PAYMENT_TYPES)) {
    const doc = await model.findOne(filter);
    if (doc) return { type, doc };
  }
  return null;
};
