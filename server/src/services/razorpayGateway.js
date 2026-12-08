import crypto from 'crypto';
import { config, isRazorpayConfigured } from '../config/env.js';

const BASE_URL = 'https://api.razorpay.com/v1';
const TIMEOUT_MS = 15000;

export class GatewayError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'GatewayError';
    this.status = status;
  }
}

const call = async (method, path, body) => {
  const credentials = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new GatewayError(`Razorpay is unreachable: ${error.message}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new GatewayError(data?.error?.description || `Razorpay error ${res.status}`, res.status);
  return data;
};

export const createLink = (body) => call('POST', '/payment_links', body);
export const fetchLink = (linkId) => call('GET', `/payment_links/${encodeURIComponent(linkId)}`);
export const cancelLink = (linkId) => call('POST', `/payment_links/${encodeURIComponent(linkId)}/cancel`);
export const refundPayment = (paymentId, body) => call('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, body);
export const fetchRefund = (refundId) => call('GET', `/refunds/${encodeURIComponent(refundId)}`);

const matches = (secret, payload, signature) => {
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(payload).digest('hex'));
  const received = Buffer.from(String(signature));
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
};

export const verifyCallbackSignature = ({ linkId, referenceId, status, paymentId, signature }) =>
  isRazorpayConfigured() && Boolean(signature) && matches(config.razorpayKeySecret, `${linkId}|${referenceId}|${status}|${paymentId}`, signature);

export const verifyWebhookSignature = (rawBody, signature) =>
  Boolean(config.razorpayWebhookSecret && signature && rawBody) && matches(config.razorpayWebhookSecret, rawBody, signature);
