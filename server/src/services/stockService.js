import { Product } from '../models/Product.js';
import { AppError } from '../middlewares/errorHandler.js';

export const releaseStock = async (items) => {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stockQuantity: item.quantity } });
  }
};

const shortageMessage = async (productId) => {
  const product = await Product.findById(productId).select('name stockQuantity');
  if (!product) return 'One of the products is no longer available';
  return product.stockQuantity > 0
    ? `Only ${product.stockQuantity} unit(s) of "${product.name}" left in stock`
    : `"${product.name}" is out of stock`;
};

export const reserveStock = async (items) => {
  const reserved = [];
  try {
    for (const item of items) {
      const result = await Product.updateOne(
        { _id: item.product, stockQuantity: { $gte: item.quantity } },
        { $inc: { stockQuantity: -item.quantity } }
      );
      if (result.modifiedCount !== 1) throw new AppError(await shortageMessage(item.product), 409);
      reserved.push(item);
    }
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
};
