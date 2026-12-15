import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Category } from '../models/Category.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Store } from '../models/Store.js';
import { User } from '../models/User.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

const categorySchema = z.object({
  parentId: z
    .string()
    .refine((val) => mongoose.isValidObjectId(val), 'Noto‘g‘ri parentId')
    .nullable()
    .optional(),
  name: z.object({
    uz: z.string().trim().min(1),
    ru: z.string().trim().optional().default(''),
    en: z.string().trim().optional().default(''),
  }),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  isActive: z.boolean().optional().default(true),
});

adminRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 }).lean();
    res.json({ data: categories });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/categories', async (req, res, next) => {
  try {
    const input = categorySchema.parse(req.body);
    const category = await Category.create({
      ...input,
      parentId: input.parentId ?? null,
    });
    res.status(201).json({ data: category });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Kategoriya ID noto‘g‘ri.');
    }
    const input = categorySchema.partial().parse(req.body);
    const updated = await Category.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).lean();
    if (!updated) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategoriya topilmadi.');
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Kategoriya ID noto‘g‘ri.');
    }
    const deleted = await Category.findByIdAndDelete(id).lean();
    if (!deleted) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategoriya topilmadi.');
    res.json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/products', async (_req, res, next) => {
  try {
    const products = await Product.find()
      .populate('storeId', 'name slug status')
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: products });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Mahsulot ID noto‘g‘ri.');
    }
    const input = z
      .object({
        status: z.enum(['draft', 'active', 'archived']).optional(),
        price: z.number().min(0).optional(),
        stockQuantity: z.number().int().min(0).optional(),
      })
      .parse(req.body);

    const updated = await Product.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).lean();
    if (!updated) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Mahsulot ID noto‘g‘ri.');
    }
    const deleted = await Product.findByIdAndDelete(id).lean();
    if (!deleted) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    res.json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/stores', async (_req, res, next) => {
  try {
    const stores = await Store.find().populate('ownerId', 'fullName email').sort({ createdAt: -1 }).lean();
    res.json({ data: stores });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/stores/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Do‘kon ID noto‘g‘ri.');
    }
    const { status } = z.object({ status: z.enum(['pending', 'active', 'suspended']) }).parse(req.body);
    const updated = await Store.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
    if (!updated) throw new AppError(404, 'STORE_NOT_FOUND', 'Do‘kon topilmadi.');
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/orders', async (_req, res, next) => {
  try {
    const orders = await Order.find().populate('customerId', 'fullName email phone').sort({ createdAt: -1 }).lean();
    res.json({ data: orders });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/orders/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Buyurtma ID noto‘g‘ri.');
    }
    const { status } = z
      .object({ status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']) })
      .parse(req.body);
    const updated = await Order.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
    if (!updated) throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().select('fullName email phone role isActive createdAt').sort({ createdAt: -1 }).lean();
    res.json({ data: users });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/users/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Foydalanuvchi ID noto‘g‘ri.');
    }
    const input = z
      .object({
        role: z.enum(['customer', 'seller', 'admin']).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await User.findByIdAndUpdate(id, { $set: input }, { new: true })
      .select('fullName email phone role isActive createdAt')
      .lean();
    if (!updated) throw new AppError(404, 'USER_NOT_FOUND', 'Foydalanuvchi topilmadi.');
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});
