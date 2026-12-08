import { SamuhikPuja } from '../models/SamuhikPuja.js';

export const takeSeat = async (pujaId) => {
  const result = await SamuhikPuja.updateOne(
    { _id: pujaId, $expr: { $lt: [{ $ifNull: ['$enrolledCount', 0] }, '$maxDevotees'] } },
    { $inc: { enrolledCount: 1 } }
  );
  return result.modifiedCount === 1;
};

export const freeSeat = (pujaId) => SamuhikPuja.updateOne({ _id: pujaId, enrolledCount: { $gt: 0 } }, { $inc: { enrolledCount: -1 } });
