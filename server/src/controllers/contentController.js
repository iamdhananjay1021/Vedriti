import { z } from 'zod';
import mongoose from 'mongoose';
import { Media } from '../models/Media.js';
import { Banner, BANNER_TARGETS } from '../models/Banner.js';
import { HOME_SECTION_KEYS, QUICK_ACTION_IDS, getSettings } from '../models/Settings.js';
import { detectImageType, mediaUrl } from '../utils/media.js';
import { AppError, asyncHandler } from '../middlewares/errorHandler.js';
import { DATE_REGEX, nowInIst } from '../utils/time.js';
import { todaysPanchang, upcomingVrats } from '../services/panchangService.js';

const MAX_MEDIA_BYTES = 10 * 1024 * 1024;

export const uploadMedia = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!Buffer.isBuffer(body) || !body.length) throw new AppError('Send the media file as the request body (JPEG, PNG, WebP or PDF)', 400);
  if (body.length > MAX_MEDIA_BYTES) throw new AppError('File is too large. Maximum size is 10 MB.', 413);
  const contentType = detectImageType(body);
  if (!contentType) throw new AppError('Only JPEG, PNG, WebP images or PDF documents are allowed', 415);
  const media = await Media.create({ data: body, contentType, size: body.length });
  res.status(201).json({ success: true, data: { id: media._id.toString(), url: mediaUrl(media._id), contentType } });
});

export const serveMedia = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Image not found', 404);
  const media = await Media.findById(req.params.id).lean();
  if (!media) throw new AppError('Image not found', 404);
  res.set({
    'Content-Type': media.contentType,
    'Content-Length': String(media.size),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(media.data.buffer ? Buffer.from(media.data.buffer) : media.data);
});

const optionalDate = z.union([z.string().regex(DATE_REGEX), z.literal('')]).default('');

export const BannerSchema = z
  .object({
    title: z.string().trim().min(2, 'Title is required').max(80),
    subtitle: z.string().trim().max(160).default(''),
    imageUrl: z.union([z.string().trim().url(), z.literal('')]).default(''),
    ctaLabel: z.string().trim().max(30).default(''),
    targetType: z.enum(BANNER_TARGETS).default('NONE'),
    targetRef: z.string().trim().max(120).default(''),
    startsOn: optionalDate,
    endsOn: optionalDate,
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().default(0),
  })
  .refine((b) => b.targetType !== 'PUJA' || b.targetRef, { message: 'Select which puja to open', path: ['targetRef'] })
  .refine((b) => !b.startsOn || !b.endsOn || b.startsOn <= b.endsOn, { message: 'End date must be after start date', path: ['endsOn'] });

const requireId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Banner not found', 404);
};

export const listBanners = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await Banner.find().sort({ sortOrder: 1, createdAt: -1 }) });
});

export const createBanner = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await Banner.create(req.body) });
});

export const updateBanner = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw new AppError('Banner not found', 404);
  banner.set(req.body);
  await banner.save();
  res.json({ success: true, data: banner });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const result = await Banner.deleteOne({ _id: req.params.id });
  if (!result.deletedCount) throw new AppError('Banner not found', 404);
  res.json({ success: true });
});

export const getHome = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  const today = nowInIst().date;
  const banners = await Banner.find({
    isActive: true,
    $and: [
      { $or: [{ startsOn: '' }, { startsOn: { $lte: today } }] },
      { $or: [{ endsOn: '' }, { endsOn: { $gte: today } }] },
    ],
  }).sort({ sortOrder: 1, createdAt: -1 });

  const home = settings.home;
  const panchang = todaysPanchang(settings);
  const added = (home.festivals || [])
    .filter((f) => f.date >= today)
    .map((f) => ({ id: `festival-${f.date}-${f.name}`, date: f.date, name: f.name, nameHindi: f.nameHindi || f.name, pujaSlug: f.pujaSlug || '' }));
  const vrats = [...added, ...upcomingVrats(settings.panchangCity)].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20);
  const rashifal =
    home.rashifal?.date === today
      ? home.rashifal.items
          .filter((i) => i.prediction)
          .map((i) => ({ rashi: i.rashi, prediction: i.prediction, luckyColor: i.luckyColor, luckyNumber: i.luckyNumber, remedy: i.remedy }))
      : [];

  res.json({
    success: true,
    data: {
      banners,
      announcement: home.announcement?.enabled && home.announcement.text ? home.announcement.text : null,
      panchang,
      vrats,
      rashifal,
      images: (home.images || []).map((i) => ({ key: i.key, url: i.url })),
      geeta: home.geeta?.sanskrit
        ? { chapter: home.geeta.chapter, verse: home.geeta.verse, sanskrit: home.geeta.sanskrit, hindi: home.geeta.hindi, lesson: home.geeta.lesson }
        : null,
      sections: { ...Object.fromEntries(HOME_SECTION_KEYS.map((k) => [k, true])), ...(home.sections?.toObject?.() ?? home.sections ?? {}) },
      sectionOrder: [...new Set([...(home.sectionOrder || []).filter((k) => HOME_SECTION_KEYS.includes(k)), ...HOME_SECTION_KEYS])],
      quickActions: [
        ...(home.quickActions || []).filter((a) => QUICK_ACTION_IDS.includes(a.id)).map((a) => ({ id: a.id, enabled: a.enabled })),
        ...QUICK_ACTION_IDS.filter((id) => !(home.quickActions || []).some((a) => a.id === id)).map((id) => ({ id, enabled: true })),
      ],
      pandit: {
        name: settings.panditName,
        title: settings.panditTitle,
        bio: settings.panditBio,
        experienceYears: settings.experienceYears,
        photoUrl: home.pandit?.photoUrl || '',
        languages: home.pandit?.languages || [],
        specialities: home.pandit?.specialities || [],
        quote: home.pandit?.quote || '',
        showStats: home.pandit?.showStats !== false,
        stats: (home.pandit?.stats || []).map((s) => ({ label: s.label, value: s.value })),
      },
      testimonials: (home.testimonials || []).map((t) => ({ id: String(t._id), name: t.name, city: t.city, puja: t.puja, rating: t.rating, text: t.text })),
    },
  });
});
