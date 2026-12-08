import { z } from 'zod';
import mongoose from 'mongoose';
import { ChatImage, PanditMessage, PanditThread } from '../models/PanditChat.js';
import { chatImageUrl, isValidChatImageRequest } from '../utils/chatImage.js';
import { detectImageType } from '../utils/media.js';
import { sendPush } from '../services/pushService.js';
import { getSettings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';

const HISTORY_LIMIT = 150;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export const ChatMessageSchema = z.object({
  text: z.string().trim().min(1, 'Please type a message').max(1000, 'Message is too long'),
});

const serialize = (m) => ({
  id: m._id.toString(),
  sender: m.sender,
  text: m.text,
  imageUrl: m.image ? chatImageUrl(m.image.toString()) : '',
  createdAt: m.createdAt,
  readAt: m.readAt,
});

const history = async (userId) => {
  const messages = await PanditMessage.find({ user: userId }).sort({ createdAt: -1 }).limit(HISTORY_LIMIT);
  return messages.reverse().map(serialize);
};

const markRead = async (userId, sender, counter) => {
  const result = await PanditMessage.updateMany({ user: userId, sender, readAt: null }, { readAt: new Date() });
  if (result.modifiedCount) await PanditThread.updateOne({ user: userId }, { [counter]: 0 });
};

const addMessage = async (userId, sender, { text = '', image = null }) => {
  const message = await PanditMessage.create({ user: userId, sender, text, image });
  const counter = sender === 'USER' ? 'unreadForPandit' : 'unreadForUser';
  await PanditThread.updateOne(
    { user: userId },
    { $set: { lastText: image ? 'Photo' : text.slice(0, 200), lastSender: sender, lastAt: message.createdAt }, $inc: { [counter]: 1 } },
    { upsert: true }
  );
  return serialize(message);
};

export const getMyChat = asyncHandler(async (req, res) => {
  await markRead(req.userId, 'PANDIT', 'unreadForUser');
  res.json({ success: true, data: { messages: await history(req.userId) } });
});

export const getMyUnread = asyncHandler(async (req, res) => {
  const thread = await PanditThread.findOne({ user: req.userId }).select('unreadForUser');
  res.json({ success: true, data: { unread: thread?.unreadForUser || 0 } });
});

export const sendMyMessage = asyncHandler(async (req, res) => {
  const message = await addMessage(req.userId, 'USER', { text: req.body.text });
  res.status(201).json({ success: true, data: message });
});

const storeImage = async (userId, body) => {
  if (!Buffer.isBuffer(body) || !body.length) throw new AppError('Send a JPEG, PNG or WebP photo', 400);
  if (body.length > MAX_IMAGE_BYTES) throw new AppError('Photo is too large. Maximum size is 3 MB.', 413);
  const contentType = detectImageType(body);
  if (!contentType?.startsWith('image/')) throw new AppError('Only JPEG, PNG or WebP photos are allowed', 415);
  return ChatImage.create({ user: userId, data: body, contentType, size: body.length });
};

const notifyReply = async (userId) => {
  const settings = await getSettings();
  await sendPush(userId, { title: settings.panditName || 'Pandit Ji', body: 'You have a new message', data: { type: 'chat' } });
};

export const sendMyImage = asyncHandler(async (req, res) => {
  const image = await storeImage(req.userId, req.body);
  const message = await addMessage(req.userId, 'USER', { image: image._id });
  res.status(201).json({ success: true, data: message });
});

export const serveChatImage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id) || !isValidChatImageRequest(id, Number(req.query.e), req.query.s)) {
    throw new AppError('Image not found', 404);
  }
  const image = await ChatImage.findById(id).lean();
  if (!image) throw new AppError('Image not found', 404);
  res.set({
    'Content-Type': image.contentType,
    'Content-Length': String(image.size),
    'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(image.data.buffer ? Buffer.from(image.data.buffer) : image.data);
});

const requireDevotee = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) throw new AppError('Devotee not found', 404);
  const user = await User.findById(userId).select('name phone email city gotra rashi dateOfBirth timeOfBirth placeOfBirth avatarUrl');
  if (!user) throw new AppError('Devotee not found', 404);
  return user;
};

const devotee = (user) => ({
  id: user._id.toString(),
  name: user.name || 'Devotee',
  phone: user.phone || '',
  email: user.email || '',
  city: user.city || '',
  gotra: user.gotra || '',
  rashi: user.rashi || '',
  dateOfBirth: user.dateOfBirth || '',
  timeOfBirth: user.timeOfBirth || '',
  placeOfBirth: user.placeOfBirth || '',
});

export const listThreads = asyncHandler(async (req, res) => {
  const threads = await PanditThread.find().sort({ lastAt: -1 }).limit(200).populate('user', 'name phone email city');
  res.json({
    success: true,
    data: threads
      .filter((t) => t.user)
      .map((t) => ({
        userId: t.user._id.toString(),
        name: t.user.name || 'Devotee',
        phone: t.user.phone || t.user.email || '',
        city: t.user.city || '',
        lastText: t.lastText,
        lastSender: t.lastSender,
        lastAt: t.lastAt,
        unread: t.unreadForPandit,
      })),
  });
});

export const getThread = asyncHandler(async (req, res) => {
  const user = await requireDevotee(req.params.userId);
  await markRead(user._id, 'USER', 'unreadForPandit');
  res.json({ success: true, data: { devotee: devotee(user), messages: await history(user._id) } });
});

export const replyToThread = asyncHandler(async (req, res) => {
  const user = await requireDevotee(req.params.userId);
  const message = await addMessage(user._id, 'PANDIT', { text: req.body.text });
  notifyReply(user._id).catch(() => undefined);
  res.status(201).json({ success: true, data: message });
});

export const replyWithImage = asyncHandler(async (req, res) => {
  const user = await requireDevotee(req.params.userId);
  const image = await storeImage(user._id, req.body);
  const message = await addMessage(user._id, 'PANDIT', { image: image._id });
  notifyReply(user._id).catch(() => undefined);
  res.status(201).json({ success: true, data: message });
});

export const unreadThreadCount = () => PanditThread.countDocuments({ unreadForPandit: { $gt: 0 } });
