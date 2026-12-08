import { z } from 'zod';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';
import { applyPaid, applyRefundEvent, findByLinkId, startPayment, syncPayment } from '../services/paymentService.js';
import { PAYMENT_TYPES } from '../services/paymentTypes.js';
import { verifyCallbackSignature, verifyWebhookSignature } from '../services/razorpayGateway.js';

export const PayNowSchema = z.object({
  type: z.enum(['booking', 'order', 'kundli', 'samuhik']),
  reference: z.string().trim().min(4).max(40),
});

const APP_RETURN_URL = 'vedrit://payment';

const websiteUrl = () => (process.env.WEBSITE_URL || 'https://vedrit.in').replace(/[/]+$/, '');
const webReturnUrl = (doc, status) => `${websiteUrl()}/orders/view?id=${encodeURIComponent(doc.orderId)}&payment=${status}`;

const isWebOrder = (found) => found?.type === 'order' && found.doc.channel === 'web';

const resultPage = (title, message, status) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#FAF6EE;color:#2A170F;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px}
.c{max-width:360px}.om{font-size:56px;color:#C65D24}h1{font-size:22px;margin:12px 0}p{color:#594D44}
a,button{display:inline-block;margin-top:16px;background:#C65D24;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;border:0;font-size:15px}
.s{background:#fff;color:#C65D24;border:1px solid #C65D24}</style></head>
<body><div class="c"><div class="om">ॐ</div><h1>${title}</h1><p>${message}</p>
<a href="${APP_RETURN_URL}?status=${status}">Return to VedRit app</a></div>
<script>setTimeout(function(){location.href='${APP_RETURN_URL}?status=${status}'},1500)</script></body></html>`;

const findOwned = async (type, reference, userId) => {
  const { model, idField, userField } = PAYMENT_TYPES[type];
  const doc = await model.findOne({ [idField]: reference, [userField]: userId });
  if (!doc) throw new AppError('Record not found', 404);
  return doc;
};

export const payNow = asyncHandler(async (req, res) => {
  const { type, reference } = req.body;
  const { doc } = await syncPayment(type, await findOwned(type, reference, req.userId));
  if (doc.paymentStatus === 'PAID') throw new AppError('Payment is already completed', 409);
  if (doc.paymentStatus === 'REFUNDED') throw new AppError('This payment was refunded', 409);
  if (PAYMENT_TYPES[type].closedStatuses.includes(doc.status)) throw new AppError('This request is no longer active', 409);
  if (doc.paymentMethod === 'COD') throw new AppError('This order is cash on delivery', 400);

  const link = await startPayment(type, doc, {
    customer: { name: doc.devoteeName || doc.name || req.user.name, phone: doc.phone || doc.contactPhone, email: req.user.email },
    description: `VedRit ${type} ${reference}`,
  });
  res.json({ success: true, data: { paymentUrl: link.url } });
});

export const getPaymentStatus = asyncHandler(async (req, res) => {
  const { type, reference } = PayNowSchema.parse(req.params);
  const { doc } = await syncPayment(type, await findOwned(type, reference, req.userId));
  res.json({ success: true, data: { paymentStatus: doc.paymentStatus, status: doc.status, refundStatus: doc.refund?.status || '' } });
});

const readCallback = (q) => ({
  linkId: String(q.razorpay_payment_link_id || ''),
  referenceId: String(q.razorpay_payment_link_reference_id || ''),
  status: String(q.razorpay_payment_link_status || ''),
  paymentId: String(q.razorpay_payment_id || ''),
  signature: String(q.razorpay_signature || ''),
});

const settleCallback = async (params) => {
  if (params.status === 'paid' && verifyCallbackSignature(params)) {
    return applyPaid({ linkId: params.linkId, paymentId: params.paymentId });
  }
  const found = await findByLinkId(params.linkId);
  if (!found) return null;
  const { doc } = await syncPayment(found.type, found.doc);
  return { type: found.type, doc };
};

export const paymentCallback = asyncHandler(async (req, res) => {
  const found = await settleCallback(readCallback(req.query));
  const status = found?.doc.paymentStatus === 'PAID' ? 'paid' : found?.doc.paymentStatus === 'REFUNDED' ? 'refunded' : 'failed';
  if (isWebOrder(found)) return res.redirect(303, webReturnUrl(found.doc, status));

  const [title, message] = {
    paid: ['Payment successful', 'Your payment is confirmed.'],
    refunded: ['Payment refunded', 'This booking or order was already closed, so your money is being returned.'],
    failed: ['Payment not completed', 'Your payment was not completed. You can retry from the app.'],
  }[status];
  res.send(resultPage(title, message, status === 'paid' ? 'paid' : 'failed'));
});

const WEBHOOK_HANDLERS = {
  'payment_link.paid': ({ payment_link: link, payment }) =>
    applyPaid({ linkId: link?.entity?.id, paymentId: payment?.entity?.id, amountPaise: link?.entity?.amount_paid }),
  'refund.processed': ({ refund }) => applyRefundEvent(refund.entity, 'PROCESSED'),
  'refund.failed': ({ refund }) => applyRefundEvent(refund.entity, 'FAILED'),
};

export const paymentWebhook = asyncHandler(async (req, res) => {
  if (!verifyWebhookSignature(req.rawBody, req.headers['x-razorpay-signature'])) {
    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }
  const handle = WEBHOOK_HANDLERS[req.body?.event];
  if (handle) await handle(req.body.payload || {});
  res.json({ success: true });
});
