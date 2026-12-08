import mongoose from 'mongoose';
import { PRODUCT_CATEGORIES } from '../config/constants.js';

const { Schema } = mongoose;

const ProductSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, trim: true, default: '' },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0, default: 0 },
    description: { type: String, trim: true, default: '' },
    itemsIncluded: { type: [String], default: [] },
    stockQuantity: { type: Number, default: 0, min: 0 },
    imageUrl: { type: String, trim: true, default: '' },
    gallery: { type: [String], default: [] },
    badge: { type: String, trim: true, default: '' },
    rating: { type: Number, default: 5, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    // Astro & Spiritual Product Attributes
    isAstroProduct: { type: Boolean, default: false, index: true },
    astroType: {
      type: String,
      enum: ['GEMSTONE', 'RUDRAKSHA', 'YANTRA', 'BRACELET', 'PUJA_KIT', 'OTHER'],
      default: 'OTHER',
    },
    rashi: { type: [String], default: [] }, // e.g. ['Aries', 'Scorpio'] or ['मेष', 'वृश्चिक']
    planet: { type: String, trim: true, default: '' }, // e.g. 'बृहस्पति (Jupiter)'
    deity: { type: String, trim: true, default: '' }, // e.g. 'भगवान शिव', 'माँ लक्ष्मी'
    origin: { type: String, trim: true, default: '' }, // e.g. 'नेपाल (Nepal)', 'सीलोन (Ceylon)'
    labCertified: { type: Boolean, default: true },
    labCertificateUrl: { type: String, trim: true, default: '' },
    carats: { type: Number, default: 0 },
    metalOptions: {
      type: [
        {
          name: { type: String, required: true },
          priceDelta: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    requiresSankalp: { type: Boolean, default: false },
    wearingVidhi: {
      day: { type: String, default: '' },
      time: { type: String, default: '' },
      finger: { type: String, default: '' },
      mantra: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ProductSchema.virtual('inStock').get(function inStock() {
  return this.stockQuantity > 0;
});

ProductSchema.set('toJSON', { virtuals: true, versionKey: false });

export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
