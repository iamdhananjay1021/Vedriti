import { z } from 'zod';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { getSettings } from '../models/Settings.js';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';
import { startPayment, syncPayment } from '../services/paymentService.js';
import { releaseStock, reserveStock } from '../services/stockService.js';
import { cancelOrder } from '../services/cancellationService.js';
import { notifyOrder } from '../services/notificationService.js';
import { generateReference, normalizePhone } from '../utils/ids.js';
import { ID_PREFIX } from '../config/constants.js';

export const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
        selectedMetal: z.string().optional(),
        ringSize: z.string().optional(),
      })
    )
    .min(1, 'Your cart is empty')
    .max(30),
  name: z.string().trim().min(2, 'Name is required').max(80),
  phone: z.string().trim().min(10).max(16),
  address: z.string().trim().min(5, 'Full address is required').max(300),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Valid 6-digit PIN code is required'),
  paymentMethod: z.enum(['ONLINE', 'COD']),
  channel: z.enum(['app', 'web']).default('app'),
  requestKey: z.string().trim().min(8).max(64).optional(),
  sankalpName: z.string().trim().optional(),
  sankalpGotra: z.string().trim().optional(),
  sankalpRashi: z.string().trim().optional(),
  devoteeNote: z.string().trim().optional(),
});

export const serializeOrder = (o) => ({
  id: o._id.toString(),
  orderId: o.orderId,
  channel: o.channel || 'app',
  items: o.items.map((i) => ({
    productId: i.product.toString(),
    name: i.name,
    imageUrl: i.imageUrl,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    totalPrice: i.totalPrice,
    selectedMetal: i.selectedMetal || '',
    ringSize: i.ringSize || '',
  })),
  name: o.name,
  phone: o.phone,
  address: o.address,
  city: o.city,
  state: o.state,
  pinCode: o.pinCode,
  sankalpName: o.sankalpName || '',
  sankalpGotra: o.sankalpGotra || '',
  sankalpRashi: o.sankalpRashi || '',
  devoteeNote: o.devoteeNote || '',
  subtotal: o.subtotal,
  deliveryCharge: o.deliveryCharge,
  totalAmount: o.totalAmount,
  paymentMethod: o.paymentMethod,
  paymentStatus: o.paymentStatus,
  paymentUrl: o.paymentMethod === 'ONLINE' && o.paymentStatus === 'PENDING' && o.status !== 'CANCELLED' ? o.paymentLinkUrl || null : null,
  refundStatus: o.refund?.status || '',
  refundAmount: o.refund?.amount || 0,
  refundError: o.refund?.error || '',
  status: o.status,
  courierPartner: o.courierPartner,
  trackingNumber: o.trackingNumber,
  adminNote: o.adminNote,
  cancelReason: o.cancelReason,
  createdAt: o.createdAt,
});

const findByRequestKey = (userId, requestKey) => (requestKey ? Order.findOne({ user: userId, requestKey }) : null);

const sendOrder = (res, order, status = 200) => res.status(status).json({ success: true, data: serializeOrder(order) });

export const createOrder = asyncHandler(async (req, res) => {
  const body = req.body;
  const repeated = await findByRequestKey(req.userId, body.requestKey);
  if (repeated) return sendOrder(res, repeated);

  const settings = await getSettings();
  const phone = normalizePhone(body.phone);
  if (!phone) throw new AppError('Please enter a valid 10-digit mobile number', 400);
  if (body.paymentMethod === 'COD' && !settings.allowCod) throw new AppError('Cash on delivery is not available', 400);

  const merged = new Map();
  for (const item of body.items) {
    if (!mongoose.isValidObjectId(item.productId)) throw new AppError('One of the products is no longer available', 404);
    merged.set(item.productId, (merged.get(item.productId) || 0) + item.quantity);
  }

  const products = await Product.find({ _id: { $in: [...merged.keys()] }, isActive: true });
  if (products.length !== merged.size) throw new AppError('One of the products is no longer available', 404);

  const reserved = products.map((p) => ({ product: p._id, quantity: merged.get(p._id.toString()) }));
  await reserveStock(reserved);

  const itemMap = new Map();
  for (const i of body.items) {
    itemMap.set(i.productId, i);
  }

  const items = products.map((p) => {
    const quantity = merged.get(p._id.toString());
    const raw = itemMap.get(p._id.toString());
    return {
      product: p._id,
      name: p.name,
      imageUrl: p.imageUrl,
      quantity,
      unitPrice: p.price,
      totalPrice: p.price * quantity,
      selectedMetal: raw?.selectedMetal || '',
      ringSize: raw?.ringSize || '',
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);
  const deliveryCharge = subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge;

  const order = new Order({
    orderId: generateReference(ID_PREFIX.ORDER),
    user: req.userId,
    items,
    channel: body.channel,
    requestKey: body.requestKey,
    name: body.name,
    phone,
    address: body.address,
    city: body.city,
    state: body.state,
    pinCode: body.pinCode,
    sankalpName: body.sankalpName || '',
    sankalpGotra: body.sankalpGotra || '',
    sankalpRashi: body.sankalpRashi || '',
    devoteeNote: body.devoteeNote || '',
    subtotal,
    deliveryCharge,
    totalAmount: subtotal + deliveryCharge,
    paymentMethod: body.paymentMethod,
    paymentStatus: 'PENDING',
    status: 'PLACED',
  });

  try {
    await order.save();
    if (order.paymentMethod === 'ONLINE') {
      await startPayment('order', order, {
        customer: { name: body.name, phone, email: req.user.email },
        description: `VedRit order ${order.orderId}`,
      });
    }
  } catch (error) {
    await releaseStock(reserved);
    if (!order.isNew) await Order.deleteOne({ _id: order._id });
    const winner = error.code === 11000 ? await findByRequestKey(req.userId, body.requestKey) : null;
    if (winner) return sendOrder(res, winner);
    throw error;
  }

  await User.updateOne(
    { _id: req.userId, address: { $in: [null, ''] } },
    { address: body.address, city: body.city, state: body.state, pinCode: body.pinCode }
  );
  await User.updateOne({ _id: req.userId, name: { $in: [null, ''] } }, { name: body.name });

  if (order.paymentMethod === 'COD') await notifyOrder(order, 'PLACED');
  sendOrder(res, order, 201);
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: orders.map(serializeOrder) });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId, user: req.userId });
  if (!order) throw new AppError('Order not found', 404);
  sendOrder(res, (await syncPayment('order', order)).doc);
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId, user: req.userId });
  if (!order) throw new AppError('Order not found', 404);
  if (!['PLACED', 'CONFIRMED'].includes(order.status)) {
    throw new AppError('This order has already been shipped and cannot be cancelled', 400);
  }
  const { doc } = await syncPayment('order', order);
  sendOrder(res, await cancelOrder(doc, { by: 'USER', reason: req.body?.reason || 'Cancelled by customer' }));
});
