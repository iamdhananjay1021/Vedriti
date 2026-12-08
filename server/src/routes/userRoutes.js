import express, { Router } from 'express';
import * as push from '../controllers/pushController.js';
import * as bookings from '../controllers/bookingController.js';
import * as orders from '../controllers/orderController.js';
import * as kundli from '../controllers/kundliController.js';
import * as payments from '../controllers/paymentController.js';
import * as devotee from '../controllers/devoteeController.js';
import * as samuhik from '../controllers/samuhikController.js';
import * as broadcast from '../controllers/broadcastController.js';
import { requireAuth, requireCompleteProfile } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateRequest.js';
import * as panditChat from '../controllers/panditChatController.js';
import { chatReadLimiter, chatSendLimiter, eventLimiter } from '../middlewares/rateLimiter.js';
import * as growth from '../controllers/growthController.js';

const router = Router();

router.use(requireAuth);

// Nitya Puja Virtual Mandir & Japa Tracker
router.post('/nitya-puja', validateBody(devotee.NityaPujaSchema), devotee.recordNityaPuja);
router.post('/japa', validateBody(devotee.JapaSchema), devotee.recordJapa);

// Samuhik Mahapuja (₹101 / ₹251 Micro-Dakshina Group Pujas)
router.post('/samuhik-pujas/:id/join', validateBody(samuhik.EnrollSchema), samuhik.enrollInSamuhikPuja);
router.get('/samuhik-bookings', samuhik.listMySamuhikBookings);

router.post('/bookings', requireCompleteProfile, validateBody(bookings.CreateBookingSchema), bookings.createBooking);
router.get('/notifications', broadcast.listMyNotifications);
router.post('/notifications/read', broadcast.markNotificationsRead);

router.get('/bookings', bookings.listMyBookings);
router.get('/bookings/:bookingId', bookings.getMyBooking);
router.post('/bookings/:bookingId/cancel', validateBody(bookings.CancelSchema), bookings.cancelMyBooking);

router.post('/orders', requireCompleteProfile, validateBody(orders.CreateOrderSchema), orders.createOrder);
router.get('/orders', orders.listMyOrders);
router.get('/orders/:orderId', orders.getMyOrder);
router.post('/orders/:orderId/cancel', validateBody(bookings.CancelSchema), orders.cancelMyOrder);

router.post('/kundli', requireCompleteProfile, validateBody(kundli.SubmitKundliSchema), kundli.submitKundliRequest);
router.get('/kundli', kundli.listMyKundliRequests);
router.get('/kundli/:requestId', kundli.getMyKundliRequest);

router.post('/events', eventLimiter, validateBody(growth.AppEventsSchema), growth.trackApp);
router.post('/attribution', validateBody(growth.AttributionSchema), growth.saveAttribution);
router.get('/preferences', growth.getPreferences);
router.patch('/preferences', validateBody(growth.PreferencesSchema), growth.updatePreferences);

router.post('/push-token', validateBody(push.PushTokenSchema), push.savePushToken);
router.delete('/push-token', validateBody(push.PushTokenSchema), push.removePushToken);

router.post('/pandit-chat/image', chatSendLimiter, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '3mb' }), panditChat.sendMyImage);
router.get('/pandit-chat', chatReadLimiter, panditChat.getMyChat);
router.get('/pandit-chat/unread', chatReadLimiter, panditChat.getMyUnread);
router.post('/pandit-chat', chatSendLimiter, validateBody(panditChat.ChatMessageSchema), panditChat.sendMyMessage);

router.post('/payments/pay-now', validateBody(payments.PayNowSchema), payments.payNow);
router.get('/payments/status/:type/:reference', payments.getPaymentStatus);

export default router;
