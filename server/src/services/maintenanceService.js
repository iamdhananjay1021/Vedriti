import { Booking } from '../models/Booking.js';
import { Order } from '../models/Order.js';
import { KundliRequest } from '../models/KundliRequest.js';
import { SamuhikBooking } from '../models/SamuhikBooking.js';
import { SlotHold } from '../models/SlotHold.js';
import { PAYMENT_TYPES } from './paymentTypes.js';
import { fulfilPaid, refreshRefund, syncPayment } from './paymentService.js';
import { cancelBooking, cancelOrder, cancelSamuhik } from './cancellationService.js';
import { retryDueEmails } from './mailService.js';
import { nowInIst } from '../utils/time.js';

const BATCH = 200;
const INTERVAL_MS = 5 * 60 * 1000;
const EXPIRY_REASON = 'Payment was not completed in time';

const EXPIRABLE = [
  { type: 'order', model: Order, status: 'PLACED', cancel: cancelOrder },
  { type: 'booking', model: Booking, status: 'PENDING', cancel: cancelBooking },
  { type: 'samuhik', model: SamuhikBooking, status: 'PENDING', cancel: cancelSamuhik },
];

const each = async (docs, task) => {
  for (const doc of docs) {
    try {
      await task(doc);
    } catch (error) {
      console.error('[Maintenance]', doc._id.toString(), error.message);
    }
  }
};

const expireUnpaid = async ({ type, model, status, cancel }) => {
  const stale = await model
    .find({ paymentMethod: 'ONLINE', paymentStatus: 'PENDING', status, paymentExpiresAt: { $lt: new Date() } })
    .limit(BATCH);
  await each(stale, async (doc) => {
    const { doc: synced, checked } = await syncPayment(type, doc);
    if (!checked || synced.paymentStatus !== 'PENDING') return;
    await cancel(synced, { by: 'SYSTEM', reason: EXPIRY_REASON, allowed: [status], filter: { paymentStatus: 'PENDING', status } });
  });
};

const confirmPaidLeftovers = async () => {
  for (const { type, model, status } of EXPIRABLE) {
    const left = await model.find({ paymentMethod: 'ONLINE', paymentStatus: 'PAID', status }).limit(BATCH);
    await each(left, (doc) => fulfilPaid(type, doc));
  }
};

const checkPendingKundli = async () => {
  const recent = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const pending = await KundliRequest.find({ paymentStatus: 'PENDING', paymentLinkExpiresAt: { $gt: recent } }).limit(BATCH);
  await each(pending, (doc) => syncPayment('kundli', doc));
};

const checkRefunds = async () => {
  for (const [type, { model }] of Object.entries(PAYMENT_TYPES)) {
    const waiting = await model.find({ 'refund.status': 'PROCESSING' }).limit(BATCH);
    await each(waiting, (doc) => refreshRefund(type, doc));
  }
};

const releasePastHolds = async () => {
  const { date } = nowInIst();
  await SlotHold.deleteMany({ date: { $lt: date } });
};

export const runMaintenance = async () => {
  const jobs = [
    ...EXPIRABLE.map((entry) => () => expireUnpaid(entry)),
    confirmPaidLeftovers,
    checkPendingKundli,
    checkRefunds,
    retryDueEmails,
    releasePastHolds,
  ];
  for (const job of jobs) {
    try {
      await job();
    } catch (error) {
      console.error('[Maintenance] failed', error);
    }
  }
};

export const startMaintenance = () => {
  runMaintenance();
  return setInterval(runMaintenance, INTERVAL_MS);
};
