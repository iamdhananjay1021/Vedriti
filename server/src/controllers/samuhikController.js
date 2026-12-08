import mongoose from 'mongoose';
import { z } from 'zod';
import { SamuhikPuja } from '../models/SamuhikPuja.js';
import { SamuhikBooking } from '../models/SamuhikBooking.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';
import { generateReference, normalizePhone } from '../utils/ids.js';
import { startPayment, syncPayment } from '../services/paymentService.js';
import { freeSeat, takeSeat } from '../services/samuhikSeats.js';
import { getSettings } from '../models/Settings.js';

export const EnrollSchema = z.object({
  tierId: z.string().trim().min(1),
  devoteeName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(16).optional(),
  sankalpWish: z.string().trim().max(300).optional().default(''),
  gotra: z.string().trim().max(60).optional(),
  rashi: z.string().trim().max(40).optional(),
  familyMembers: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        relation: z.string().trim().min(1),
      })
    )
    .optional()
    .default([]),
  paymentMethod: z.enum(['ONLINE', 'PAY_LATER']).default('ONLINE'),
});

export const SamuhikPujaInputSchema = z.object({
  slug: z.string().trim().min(3),
  title: z.string().trim().min(3),
  subtitle: z.string().trim().optional(),
  deity: z.string().trim().min(2),
  templeVenue: z.string().trim().min(3),
  eventDate: z.string().trim().min(10),
  muhuratTime: z.string().trim().min(3),
  imageUrl: z.string().trim().optional(),
  description: z.string().trim().optional(),
  benefits: z.array(z.string().trim()).optional().default([]),
  vidhiInclusions: z.array(z.string().trim()).optional().default([]),
  tiers: z.array(
    z.object({
      id: z.string().trim(),
      name: z.string().trim(),
      dakshina: z.number().int().min(1),
      maxFamilyMembers: z.number().int().min(1).default(1),
      prasadIncluded: z.boolean().default(false),
      description: z.string().optional().default(''),
    })
  ),
  maxDevotees: z.number().int().min(10).default(500),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED']).default('ACTIVE'),
  isFeatured: z.boolean().default(true),
});

// Devotee / Public APIs
export const listPublicSamuhikPujas = asyncHandler(async (req, res) => {
  const pujas = await SamuhikPuja.find({ status: { $in: ['UPCOMING', 'ACTIVE'] } }).sort({ eventDate: 1 });
  res.json({ success: true, data: pujas });
});

export const getPublicSamuhikPuja = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const isObjectId = mongoose.isValidObjectId(idOrSlug);
  const puja = await SamuhikPuja.findOne(isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug });
  if (!puja) throw new AppError('Samuhik festival puja not found', 404);
  res.json({ success: true, data: puja });
});

const payLink = async (booking, user) => {
  const link = await startPayment('samuhik', booking, {
    customer: { name: booking.devoteeName, phone: booking.phone, email: user.email },
    description: `VedRit sankalp ${booking.bookingId}`,
  });
  return link.url;
};

const resumeEnrollment = async (existing, user) => {
  const { doc } = await syncPayment('samuhik', existing);
  if (doc.status !== 'PENDING') throw new AppError('You have already enrolled your Sankalp in this Mahapuja!', 409);
  return { booking: doc, paymentUrl: await payLink(doc, user) };
};

const createEnrollment = async ({ puja, tier, user, input }) => {
  const online = input.paymentMethod === 'ONLINE';
  if (!online && !(await getSettings()).allowPayLater) throw new AppError('Pay later is not available right now', 400);
  const phone = normalizePhone(input.phone || user.phone);
  if (!phone) throw new AppError('Please enter a valid 10-digit mobile number', 400);
  if (!(await takeSeat(puja._id))) throw new AppError('All seats for this Mahapuja are booked', 409);

  let booking;
  try {
    booking = await SamuhikBooking.create({
      bookingId: generateReference('SP'),
      samuhikPujaId: puja._id,
      userId: user._id,
      devoteeName: input.devoteeName || user.name || 'Yajman Devotee',
      phone,
      gotra: input.gotra || user.gotra || 'Kashyap (शिव गोत्र)',
      rashi: input.rashi || user.rashi || '',
      familyMembers: input.familyMembers || [],
      sankalpWish: input.sankalpWish || 'सुख, शांति, आरोग्य एवं समस्त मनोकामना पूर्ति हेतु',
      tierId: tier.id,
      tierName: tier.name,
      amount: tier.dakshina,
      paymentMethod: input.paymentMethod,
      paymentStatus: online ? 'PENDING' : 'PAY_LATER',
      status: online ? 'PENDING' : 'CONFIRMED',
    });
    return { booking, paymentUrl: online ? await payLink(booking, user) : null };
  } catch (error) {
    if (booking) await SamuhikBooking.deleteOne({ _id: booking._id });
    await freeSeat(puja._id);
    throw error;
  }
};

export const enrollInSamuhikPuja = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(req.userId);
  if (!user) throw new AppError('Devotee account not found', 404);

  const puja = await SamuhikPuja.findById(id);
  if (!puja) throw new AppError('Samuhik festival puja not found', 404);
  if (puja.status !== 'ACTIVE' && puja.status !== 'UPCOMING') {
    throw new AppError('This festival puja is no longer accepting new sankalp bookings', 400);
  }

  const tier = puja.tiers.find((t) => t.id === req.body.tierId);
  if (!tier) throw new AppError('Invalid dakshina tier selected', 400);

  const existing = await SamuhikBooking.findOne({ samuhikPujaId: puja._id, userId: user._id, status: { $ne: 'CANCELLED' } });
  const { booking, paymentUrl } = existing
    ? await resumeEnrollment(existing, user)
    : await createEnrollment({ puja, tier, user, input: req.body });

  res.status(existing ? 200 : 201).json({
    success: true,
    data: {
      booking,
      paymentUrl,
      pujaTitle: puja.title,
      templeVenue: puja.templeVenue,
      eventDate: puja.eventDate,
    },
  });
});

export const listMySamuhikBookings = asyncHandler(async (req, res) => {
  const bookings = await SamuhikBooking.find({ userId: req.userId })
    .populate('samuhikPujaId', 'title subtitle deity templeVenue eventDate muhuratTime imageUrl status sankalpVideoUrl')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: bookings });
});

// Admin APIs
export const adminListSamuhikPujas = asyncHandler(async (req, res) => {
  const pujas = await SamuhikPuja.find().sort({ eventDate: -1 });
  res.json({ success: true, data: pujas });
});

export const adminCreateSamuhikPuja = asyncHandler(async (req, res) => {
  const existing = await SamuhikPuja.findOne({ slug: req.body.slug });
  if (existing) throw new AppError('A puja with this URL slug already exists', 400);

  const puja = await SamuhikPuja.create(req.body);
  res.status(201).json({ success: true, data: puja });
});

export const adminUpdateSamuhikPuja = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const puja = await SamuhikPuja.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!puja) throw new AppError('Samuhik puja not found', 404);
  res.json({ success: true, data: puja });
});

export const adminGetSamuhikDevotees = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const puja = await SamuhikPuja.findById(id);
  if (!puja) throw new AppError('Samuhik puja not found', 404);

  const devotees = await SamuhikBooking.find({ samuhikPujaId: puja._id, status: { $ne: 'CANCELLED' } }).sort({ createdAt: 1 });

  res.json({
    success: true,
    data: {
      puja,
      totalDevotees: devotees.length,
      devotees,
    },
  });
});

export const adminUploadProof = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { sankalpVideoUrl, sankalpPhotos, status } = req.body;
  const puja = await SamuhikPuja.findById(id);
  if (!puja) throw new AppError('Samuhik puja not found', 404);

  if (sankalpVideoUrl !== undefined) puja.sankalpVideoUrl = sankalpVideoUrl;
  if (sankalpPhotos !== undefined) puja.sankalpPhotos = sankalpPhotos;
  if (status) puja.status = status;

  await puja.save();
  res.json({ success: true, data: puja, message: 'Sankalp proof and photos uploaded successfully' });
});
