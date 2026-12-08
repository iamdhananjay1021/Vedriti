import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { config, isResendConfigured } from '../config/env.js';
import { User } from '../models/User.js';
import { ChatImage, PanditMessage, PanditThread } from '../models/PanditChat.js';
import { ChatSession } from '../models/ChatSession.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { Otp } from '../models/Otp.js';
import { Booking } from '../models/Booking.js';
import { AppError } from '../middlewares/errorHandler.js';
import { normalizePhone } from '../utils/ids.js';
import { sendOtpEmail } from './emailService.js';
import { isSmsEnabled, sendOtpSms } from './smsService.js';
import { getSettings } from '../models/Settings.js';
import { Media } from '../models/Media.js';
import { detectImageType, mediaIdFromUrl, mediaUrl } from '../utils/media.js';
import { releaseSlot } from './slotService.js';
import { ACTIVE_BOOKING_STATUS } from '../config/constants.js';

const REQUIRED_PROFILE_FIELDS = ['name', 'phone', 'gender', 'dateOfBirth', 'address', 'city', 'state', 'pinCode'];
const BLOCKED_MESSAGE = 'This account has been blocked. Please contact support.';

export const signUserToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: 'user' }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export const signAdminToken = (email = '') =>
  jwt.sign({ sub: 'admin', role: 'admin', email }, config.jwtSecret, { expiresIn: '7d' });

const hashOtp = (key, code) => crypto.createHmac('sha256', config.jwtSecret).update(`${key}:${code}`).digest('hex');
const randomCode = () => String(crypto.randomInt(0, 10 ** config.otpLength)).padStart(config.otpLength, '0');
const hashPassword = (password) => bcrypt.hash(password, 10);

const requirePhone = (input) => {
  const phone = normalizePhone(input);
  if (!phone) throw new AppError('Please enter a valid 10-digit Indian mobile number', 400);
  return phone;
};

const cleanEmail = (email) => String(email || '').trim().toLowerCase();

const isProfileComplete = (user) => REQUIRED_PROFILE_FIELDS.every((f) => String(user[f] || '').trim().length > 0);

const authResult = async (user, isNewUser) => {
  user.lastLoginAt = new Date();
  await user.save();
  return { token: signUserToken(user), user: user.toPublic(), isNewUser };
};

const channelReady = (channel) => (channel === 'sms' ? isSmsEnabled() : isResendConfigured());

const SMS_HOURLY_LIMIT = 5;

const otpKey = (channel, target, purpose) => `${purpose}:${channel}:${target}`;

const issueOtp = async ({ channel, target, purpose }) => {
  const key = otpKey(channel, target, purpose);
  const existing = await Otp.findOne({ key });
  if (existing) {
    const waited = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (waited < config.otpResendSeconds) {
      throw new AppError(`Please wait ${Math.ceil(config.otpResendSeconds - waited)} seconds before requesting a new code`, 429);
    }
  }

  if (channel === 'sms') {
    const fresh = existing?.windowStart && Date.now() - existing.windowStart.getTime() < 3600000;
    if (fresh && existing.sendsInWindow >= SMS_HOURLY_LIMIT) {
      throw new AppError('Too many SMS requests for this number. Please try again after an hour or use email.', 429);
    }
  }

  const code = randomCode();
  const send = true;
  if (send) {
    if (channel === 'sms') await sendOtpSms(target, code);
    else await sendOtpEmail(target, code, purpose);
  }

  const now = new Date();
  await Otp.findOneAndUpdate(
    { key },
    {
      key,
      channel,
      purpose,
      codeHash: hashOtp(key, code),
      attempts: 0,
      lastSentAt: now,
      expiresAt: new Date(now.getTime() + config.otpExpiryMinutes * 60000),
      windowStart: existing?.windowStart && now.getTime() - existing.windowStart.getTime() < 3600000 ? existing.windowStart : now,
      sendsInWindow: existing?.windowStart && now.getTime() - existing.windowStart.getTime() < 3600000 ? (existing.sendsInWindow || 0) + 1 : 1,
    },
    { upsert: true }
  );

  return {
    resendInSeconds: config.otpResendSeconds,
    expiresInMinutes: config.otpExpiryMinutes,
    devOtp: !config.isProduction && !channelReady(channel) ? code : undefined,
  };
};

const consumeOtp = async ({ channel, target, purpose, code }) => {
  const key = otpKey(channel, target, purpose);
  const record = await Otp.findOne({ key });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new AppError('This code has expired. Please request a new one.', 400);
  }
  if (record.attempts >= config.otpMaxAttempts) {
    await Otp.deleteOne({ _id: record._id });
    throw new AppError('Too many wrong attempts. Please request a new code.', 429);
  }
  const expected = Buffer.from(record.codeHash, 'hex');
  const actual = Buffer.from(hashOtp(key, String(code || '').trim()), 'hex');
  if (!crypto.timingSafeEqual(expected, actual)) {
    record.attempts += 1;
    await record.save();
    const left = config.otpMaxAttempts - record.attempts;
    throw new AppError(left > 0 ? `Incorrect code. ${left} attempt(s) left.` : 'Too many wrong attempts. Please request a new code.', 400);
  }
  await Otp.deleteOne({ _id: record._id });
};

const findOrCreate = async (filter, data) => {
  let user = await User.findOne(filter);
  let isNewUser = false;
  if (!user) {
    try {
      user = await User.create(data);
      isNewUser = true;
    } catch (error) {
      if (error.code !== 11000) throw error;
      user = await User.findOne(filter);
    }
  }
  if (user.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  return { user, isNewUser };
};

const checkIdentity = async (email, phone) => {
  const [byEmail, byPhone] = await Promise.all([User.findOne({ email }), User.findOne({ phone })]);
  if (byEmail?.isBlocked || byPhone?.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  if (byEmail) {
    if (byEmail.phone && byEmail.phone !== phone) {
      throw new AppError('This email is registered with a different mobile number. Please use the same number.', 409);
    }
    if (!byEmail.phone && byPhone) throw new AppError('This mobile number is linked to another account.', 409);
  } else if (byPhone) {
    throw new AppError('This mobile number is already registered with another email. Please login with that email.', 409);
  }
  return byEmail;
};

const resolveLogin = async (email, rawPhone) => {
  const given = String(rawPhone || '').trim();
  const existing = await User.findOne({ email }).select('phone isBlocked');
  if (!existing && !given) {
    throw new AppError('No account found with this email. Please sign up with your email and mobile number.', 404);
  }
  const phone = given ? requirePhone(given) : existing?.phone || '';
  if (phone) await checkIdentity(email, phone);
  else if (existing?.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  return { existing, phone };
};

export const requestEmailOtp = async (rawEmail, rawPhone) => {
  const email = cleanEmail(rawEmail);
  const { existing, phone } = await resolveLogin(email, rawPhone);
  const result = await issueOtp({ channel: 'email', target: email, purpose: 'login' });
  return { email, phone, isNewUser: !existing, ...result };
};

export const verifyEmailOtp = async (rawEmail, rawPhone, code, name) => {
  const email = cleanEmail(rawEmail);
  const { phone } = await resolveLogin(email, rawPhone);
  await consumeOtp({ channel: 'email', target: email, purpose: 'login', code });
  const { user, isNewUser } = await findOrCreate(
    { email },
    { email, ...(phone ? { phone } : {}), authProvider: 'email', emailVerified: true, name: name?.trim() || '' }
  );
  if (!user.phone && phone) user.phone = phone;
  if (!user.emailVerified) user.emailVerified = true;
  return authResult(user, isNewUser);
};

export const signupWithEmail = async ({ email: rawEmail, phone: rawPhone, password, name, otp }) => {
  const email = cleanEmail(rawEmail);
  const phone = requirePhone(rawPhone);
  if (await User.exists({ email })) {
    throw new AppError('This email is already registered. Please login instead.', 409);
  }
  await checkIdentity(email, phone);
  await consumeOtp({ channel: 'email', target: email, purpose: 'login', code: otp });
  const { user, isNewUser } = await findOrCreate(
    { email },
    { email, phone, authProvider: 'email', name: name?.trim() || '', password: await hashPassword(password), emailVerified: true }
  );
  return authResult(user, isNewUser);
};

export const loginWithEmail = async ({ email, password }) => {
  const user = await User.findOne({ email: cleanEmail(email) }).select('+password');
  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Incorrect email or password', 401);
  }
  if (user.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  return authResult(user, false);
};

export const requestPasswordReset = async (rawEmail) => {
  const email = cleanEmail(rawEmail);
  const user = await User.findOne({ email }).select('isBlocked');
  if (!user) throw new AppError('No account found with this email. Please sign up.', 404);
  if (user.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  const result = await issueOtp({ channel: 'email', target: email, purpose: 'reset' });
  return { email, ...result };
};

export const resetPassword = async ({ email: rawEmail, otp, newPassword }) => {
  const email = cleanEmail(rawEmail);
  await consumeOtp({ channel: 'email', target: email, purpose: 'reset', code: otp });
  const user = await User.findOne({ email });
  if (!user) throw new AppError('Account not found', 404);
  if (user.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  user.password = await hashPassword(newPassword);
  user.emailVerified = true;
  return authResult(user, false);
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new AppError('Account not found', 404);
  if (user.password && !(await bcrypt.compare(currentPassword || '', user.password))) {
    throw new AppError('Current password is incorrect', 400);
  }
  user.password = await hashPassword(newPassword);
  await user.save();
};

export const ensureDevUser = async () => {
  const { name, phone: local, email, password } = config.devUser;
  const phone = normalizePhone(local);
  let user = await User.findOne({ $or: [{ email }, { phone }] });
  if (!user) user = new User({ authProvider: 'email' });
  user.set({
    email,
    phone,
    name: user.name || name,
    password: await hashPassword(password),
    emailVerified: true,
    gender: user.gender || 'MALE',
    dateOfBirth: user.dateOfBirth || '1990-01-01',
    timeOfBirth: user.timeOfBirth || '06:00',
    placeOfBirth: user.placeOfBirth || 'Varanasi, Uttar Pradesh',
    gotra: user.gotra || 'Kashyap',
    address: user.address || 'VedRit Test Address, Assi Ghat',
    city: user.city || 'Varanasi',
    state: user.state || 'Uttar Pradesh',
    pinCode: user.pinCode || '221005',
    isBlocked: false,
  });
  user.profileCompleted = isProfileComplete(user);
  await user.save();
  return user;
};

export const updateProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);

  if (updates.phone !== undefined) {
    const phone = updates.phone ? requirePhone(updates.phone) : '';
    if (user.authProvider === 'phone' && phone !== user.phone) {
      throw new AppError('Login mobile number cannot be changed', 400);
    }
    if (phone && phone !== user.phone && (await User.exists({ phone, _id: { $ne: user._id } }))) {
      throw new AppError('This mobile number is already linked to another account', 409);
    }
    user.phone = phone || undefined;
    delete updates.phone;
  }

  if (updates.email !== undefined) {
    const email = updates.email.trim().toLowerCase();
    if (['email', 'google'].includes(user.authProvider) && email !== user.email) {
      throw new AppError('Login email cannot be changed', 400);
    }
    if (email && email !== user.email && (await User.exists({ email, _id: { $ne: user._id } }))) {
      throw new AppError('This email is already linked to another account', 409);
    }
    if (email !== user.email) user.emailVerified = false;
    user.email = email || undefined;
    delete updates.email;
  }

  Object.assign(user, updates);
  user.profileCompleted = isProfileComplete(user);
  await user.save();
  return user.toPublic();
};

export const addFamilyMember = async (userId, member) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);
  if (user.familyMembers.length >= 20) throw new AppError('You can save up to 20 family members', 400);
  user.familyMembers.push(member);
  await user.save();
  return user.toPublic();
};

export const updateFamilyMember = async (userId, memberId, member) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);
  const existing = user.familyMembers.id(memberId);
  if (!existing) throw new AppError('Family member not found', 404);
  Object.assign(existing, member);
  await user.save();
  return user.toPublic();
};

export const removeFamilyMember = async (userId, memberId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);
  const existing = user.familyMembers.id(memberId);
  if (!existing) throw new AppError('Family member not found', 404);
  existing.deleteOne();
  await user.save();
  return user.toPublic();
};

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const dropAvatarMedia = async (url) => {
  const id = mediaIdFromUrl(url);
  if (id) await Media.deleteOne({ _id: id });
};

export const setAvatar = async (userId, buffer) => {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new AppError('Please choose a photo to upload', 400);
  if (buffer.length > MAX_AVATAR_BYTES) throw new AppError('Photo is too large. Maximum size is 2 MB.', 413);
  const contentType = detectImageType(buffer);
  if (!contentType) throw new AppError('Only JPEG, PNG or WebP photos are allowed', 415);
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);
  const media = await Media.create({ data: buffer, contentType, size: buffer.length });
  const previous = user.avatarUrl;
  user.avatarUrl = mediaUrl(media._id);
  await user.save();
  await dropAvatarMedia(previous);
  return user.toPublic();
};

export const removeAvatar = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Account not found', 404);
  const previous = user.avatarUrl;
  user.avatarUrl = '';
  await user.save();
  await dropAvatarMedia(previous);
  return user.toPublic();
};

export const deleteAccount = async (userId) => {
  const active = await Booking.find({ user: userId, status: { $in: ACTIVE_BOOKING_STATUS } });
  for (const booking of active) {
    booking.status = 'CANCELLED';
    booking.cancelledBy = 'USER';
    booking.cancelReason = 'Account deleted by user';
    await booking.save();
    await releaseSlot(booking._id);
  }
  const user = await User.findById(userId).select('avatarUrl');
  await dropAvatarMedia(user?.avatarUrl);
  await PanditMessage.deleteMany({ user: userId });
  await ChatImage.deleteMany({ user: userId });
  await PanditThread.deleteOne({ user: userId });
  const sessions = await ChatSession.find({ userId }).select('sessionId');
  await ChatMessage.deleteMany({ $or: [{ userId }, { sessionId: { $in: sessions.map((s) => s.sessionId) } }] });
  await ChatSession.deleteMany({ userId });
  await User.deleteOne({ _id: userId });
};

export const loginOptions = async () => {
  const settings = await getSettings();
  const auth = settings.auth || {};
  return {
    email: auth.emailLogin !== false && (isResendConfigured() || !config.isProduction),
    sms: auth.smsLogin !== false && (isSmsEnabled() || !config.isProduction),
    password: auth.passwordLogin !== false,
    google: auth.googleLogin !== false && Boolean(config.googleClientId),
    googleClientId: config.googleClientId || '',
  };
};

const parseIdentifier = (raw) => {
  const value = String(raw || '').trim();
  if (!value) throw new AppError('Please enter your email or mobile number', 400);
  if (value.includes('@')) {
    const email = cleanEmail(value);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AppError('Please enter a valid email address', 400);
    return { type: 'email', channel: 'email', email, phone: '' };
  }
  const phone = normalizePhone(value);
  if (!phone) throw new AppError('Please enter a valid email or 10-digit mobile number', 400);
  return { type: 'phone', channel: 'sms', email: '', phone };
};

const ensureChannelAllowed = async (channel) => {
  const settings = await getSettings();
  const options = await loginOptions();
  if (channel === 'sms' && !options.sms) throw new AppError('Mobile OTP login is not available right now. Please use your email.', 403);
  if (channel === 'email' && settings.auth?.emailLogin === false) throw new AppError('Email login is not available right now. Please use your mobile number.', 403);
};

const completeDetails = async (id, extra) => {
  if (id.type === 'email') {
    const given = String(extra.phone || '').trim();
    if (!given) return { missing: 'phone' };
    const phone = requirePhone(given);
    if (await User.exists({ phone })) {
      throw new AppError('This mobile number is already registered with another account. Please login with it.', 409);
    }
    return { email: id.email, phone };
  }
  const given = String(extra.email || '').trim();
  if (!given) return { missing: 'email' };
  const email = cleanEmail(given);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AppError('Please enter a valid email address', 400);
  if (await User.exists({ email })) {
    throw new AppError('This email is already registered with another account. Please login with it.', 409);
  }
  return { email, phone: id.phone };
};

const findByIdentifier = (id) => User.findOne(id.type === 'email' ? { email: id.email } : { phone: id.phone });

export const requestLoginOtp = async ({ identifier, email, phone }) => {
  const id = parseIdentifier(identifier);
  await ensureChannelAllowed(id.channel);
  const existing = await findByIdentifier(id);
  if (existing?.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);

  if (!existing) {
    const details = await completeDetails(id, { email, phone });
    if (details.missing) {
      return { channel: id.channel, isNewUser: true, needsDetails: details.missing };
    }
  }

  const target = id.type === 'email' ? id.email : id.phone;
  const result = await issueOtp({ channel: id.channel, target, purpose: 'login' });
  return { channel: id.channel, target, isNewUser: !existing, needsDetails: null, ...result };
};

export const verifyLoginOtp = async ({ identifier, otp, email, phone, name }) => {
  const id = parseIdentifier(identifier);
  await ensureChannelAllowed(id.channel);
  const existing = await findByIdentifier(id);
  if (existing?.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);

  let details = null;
  if (!existing) {
    details = await completeDetails(id, { email, phone });
    if (details.missing) throw new AppError(details.missing === 'phone' ? 'Please add your mobile number' : 'Please add your email', 400);
  }

  const target = id.type === 'email' ? id.email : id.phone;
  await consumeOtp({ channel: id.channel, target, purpose: 'login', code: otp });

  const { user, isNewUser } = existing
    ? { user: existing, isNewUser: false }
    : await findOrCreate(id.type === 'email' ? { email: id.email } : { phone: id.phone }, {
        email: details.email,
        phone: details.phone,
        authProvider: id.type === 'email' ? 'email' : 'phone',
        emailVerified: id.type === 'email',
        name: name?.trim() || '',
      });

  if (id.type === 'email' && !user.emailVerified) user.emailVerified = true;
  return authResult(user, isNewUser);
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const signupIdentity = async (rawEmail, rawPhone) => {
  const email = cleanEmail(rawEmail);
  if (!EMAIL_RE.test(email)) throw new AppError('Please enter a valid email address', 400);
  const phone = requirePhone(rawPhone);
  const [byEmail, byPhone] = await Promise.all([User.findOne({ email }), User.findOne({ phone })]);
  if (byEmail?.isBlocked || byPhone?.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
  const same = byEmail && byPhone && String(byEmail._id) === String(byPhone._id);
  if ((byEmail || byPhone) && !same) {
    throw new AppError('This email or mobile number is already registered. Please login instead.', 409);
  }
  return { email, phone, existing: byEmail || null };
};

export const requestSignupOtp = async ({ email: rawEmail, phone: rawPhone }) => {
  const { email, phone, existing } = await signupIdentity(rawEmail, rawPhone);
  const options = await loginOptions();
  const jobs = [];
  if (options.email) jobs.push({ channel: 'email', target: email });
  if (options.sms) jobs.push({ channel: 'sms', target: phone });
  if (!jobs.length) throw new AppError('Sign up is not available right now. Please try again later.', 503);

  const settled = await Promise.allSettled(jobs.map((j) => issueOtp({ ...j, purpose: 'login' })));
  const delivered = [];
  const devCodes = {};
  let firstError = null;
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      delivered.push(jobs[i].channel);
      if (r.value.devOtp) devCodes[jobs[i].channel] = r.value.devOtp;
    } else if (!firstError) firstError = r.reason;
  });
  if (!delivered.length) throw firstError;

  const first = settled.find((r) => r.status === 'fulfilled').value;
  return {
    email,
    phone,
    channels: delivered,
    isNewUser: !existing,
    resendInSeconds: first.resendInSeconds,
    expiresInMinutes: first.expiresInMinutes,
    devOtp: devCodes.email || devCodes.sms,
  };
};

export const verifySignupOtp = async ({ email: rawEmail, phone: rawPhone, otp, name }) => {
  const { email, phone, existing } = await signupIdentity(rawEmail, rawPhone);

  let verified = null;
  const errors = [];
  for (const channel of ['email', 'sms']) {
    try {
      await consumeOtp({ channel, target: channel === 'email' ? email : phone, purpose: 'login', code: otp });
      verified = channel;
      break;
    } catch (error) {
      errors.push(error);
    }
  }
  if (!verified) throw errors.find((e) => /^Incorrect|Too many/.test(e.message)) || errors[0];

  const { user, isNewUser } = existing
    ? { user: existing, isNewUser: false }
    : await findOrCreate({ email }, { email, phone, authProvider: verified === 'email' ? 'email' : 'phone', emailVerified: verified === 'email', name: name?.trim() || '' });
  if (verified === 'email' && !user.emailVerified) user.emailVerified = true;
  return authResult(user, isNewUser);
};

const googleClient = new OAuth2Client();

const readGoogleToken = async (idToken) => {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: config.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Google sign in failed. Please try again.', 401);
  }
  if (!payload?.email || !payload.email_verified) throw new AppError('Your Google email is not verified', 401);
  return { email: cleanEmail(payload.email), name: String(payload.name || '').slice(0, 80) };
};

export const googleSignIn = async ({ idToken }) => {
  const options = await loginOptions();
  if (!options.google) throw new AppError('Google sign in is not available right now', 403);
  const { email, name } = await readGoogleToken(idToken);

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.isBlocked) throw new AppError(BLOCKED_MESSAGE, 403);
    if (!existing.emailVerified) {
      throw new AppError('Please login once with the code sent to your email, then Google sign in will work.', 409);
    }
    return authResult(existing, false);
  }

  const { user, isNewUser } = await findOrCreate({ email }, { email, authProvider: 'google', emailVerified: true, name });
  return authResult(user, isNewUser);
};
