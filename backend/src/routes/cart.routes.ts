import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';

export const cartRouter = Router();

const updateCartSchema = z.object({
  productId: z.string().refine((val) => mongoose.isValidObjectId(val), 'Noto‘g‘ri mahsulot ID'),
  quantity: z.number().int().min(0).max(99),
});

cartRouter.use(requireAuth);

async function getPopulatedCart(customerId: string) {
  const cart = await Cart.findOne({ customerId })
    .populate({
      path: 'items.productId',
      select: 'name price currency stockQuantity status images storeId',
    })
    .lean();

  if (!cart) {
    return { items: [], subtotal: 0, currency: 'UZS' };
  }

  const items = cart.items
    .filter((entry) => entry.productId !== null)
    .map((entry) => {
      const product = entry.productId as unknown as {
        _id: mongoose.Types.ObjectId;
        name: { uz: string; ru: string; en: string };
        price: number;
        currency: string;
        stockQuantity: number;
        status: string;
        images: Array<{ url: string }>;
      };
      return {
        productId: product._id.toString(),
        name: product.name,
        price: product.price,
        currency: product.currency,
        stockQuantity: product.stockQuantity,
        status: product.status,
        image: product.images?.[0]?.url ?? null,
        quantity: entry.quantity,
        lineTotal: product.price * entry.quantity,
      };
    });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, subtotal, currency: 'UZS' };
}

cartRouter.get('/', async (req, res, next) => {
  try {
    const data = await getPopulatedCart(req.authUser!.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

cartRouter.put('/', async (req, res, next) => {
  try {
    const { productId, quantity } = updateCartSchema.parse(req.body);

    if (quantity > 0) {
      const product = await Product.findOne({ _id: productId, status: 'active' }).lean();
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
      }
      if (product.stockQuantity < quantity) {
        throw new AppError(400, 'INSUFFICIENT_STOCK', 'Zaxirada buncha mahsulot mavjud emas.');
      }
    }

    let cart = await Cart.findOne({ customerId: req.authUser!.id });
    if (!cart) {
      cart = await Cart.create({ customerId: req.authUser!.id, items: [] });
    }

    const index = cart.items.findIndex((item) => item.productId.toString() === productId);
    if (quantity === 0) {
      if (index !== -1) cart.items.splice(index, 1);
    } else if (index === -1) {
      cart.items.push({ productId: new mongoose.Types.ObjectId(productId), quantity });
    } else {
      cart.items[index].quantity = quantity;
    }

    await cart.save();
    const data = await getPopulatedCart(req.authUser!.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

cartRouter.delete('/', async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ customerId: req.authUser!.id }, { $set: { items: [] } });
    res.json({ data: { items: [], subtotal: 0, currency: 'UZS' } });
  } catch (error) {
    next(error);
  }
});
