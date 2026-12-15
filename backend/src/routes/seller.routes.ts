import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Store } from '../models/Store.js';

export const sellerRouter = Router();

sellerRouter.use(requireAuth, requireRole('seller', 'admin'));

const localizedRequired = z.object({
  uz: z.string().trim().min(1),
  ru: z.string().trim().optional().default(''),
  en: z.string().trim().optional().default(''),
});

const localizedOptional = z.object({
  uz: z.string().trim().optional().default(''),
  ru: z.string().trim().optional().default(''),
  en: z.string().trim().optional().default(''),
});

const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().default(''),
});

const updateStoreSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
});

const productImageSchema = z.object({
  url: z.string().trim().min(1),
  alt: localizedOptional.optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const createProductSchema = z.object({
  storeId: z.string().refine((val) => mongoose.isValidObjectId(val), 'Noto‘g‘ri do‘kon ID'),
  categoryId: z
    .string()
    .refine((val) => mongoose.isValidObjectId(val), 'Noto‘g‘ri kategoriya ID')
    .nullable()
    .optional(),
  name: localizedRequired,
  description: localizedOptional.optional(),
  sku: z.string().trim().min(1).max(64),
  price: z.number().min(0),
  stockQuantity: z.number().int().min(0).default(0),
  images: z.array(productImageSchema).max(10).optional().default([]),
  status: z.enum(['draft', 'active', 'archived']).optional().default('draft'),
});

const updateProductSchema = createProductSchema.partial().omit({ storeId: true });

function makeSlug(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'store'}-${Math.random().toString(36).slice(2, 7)}`;
}

async function getOwnedStoreIds(userId: string) {
  const stores = await Store.find({ ownerId: userId }).select('_id').lean();
  return stores.map((store) => store._id);
}

sellerRouter.get('/stores', async (req, res, next) => {
  try {
    const stores = await Store.find({ ownerId: req.authUser!.id }).sort({ createdAt: -1 }).lean();
    res.json({ data: stores });
  } catch (error) {
    next(error);
  }
});

sellerRouter.post('/stores', async (req, res, next) => {
  try {
    const input = createStoreSchema.parse(req.body);
    const store = await Store.create({
      ownerId: req.authUser!.id,
      name: input.name,
      slug: makeSlug(input.name),
      description: input.description,
      status: 'pending',
    });
    res.status(201).json({ data: store });
  } catch (error) {
    next(error);
  }
});

sellerRouter.patch('/stores/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Do‘kon identifikatori noto‘g‘ri.');
    }
    const input = updateStoreSchema.parse(req.body);
    const store = await Store.findOneAndUpdate(
      { _id: id, ownerId: req.authUser!.id },
      { $set: input },
      { new: true, runValidators: true }
    ).lean();
    if (!store) {
      throw new AppError(404, 'STORE_NOT_FOUND', 'Do‘kon topilmadi.');
    }
    res.json({ data: store });
  } catch (error) {
    next(error);
  }
});

sellerRouter.get('/products', async (req, res, next) => {
  try {
    const storeIds = await getOwnedStoreIds(req.authUser!.id);
    const products = await Product.find({ storeId: { $in: storeIds } })
      .populate('categoryId', 'name slug')
      .populate('storeId', 'name status')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: products });
  } catch (error) {
    next(error);
  }
});

sellerRouter.post('/products', async (req, res, next) => {
  try {
    const input = createProductSchema.parse(req.body);
    const store = await Store.findOne({ _id: input.storeId, ownerId: req.authUser!.id }).lean();
    if (!store) {
      throw new AppError(403, 'FORBIDDEN', 'Siz faqat o‘z do‘koningizga mahsulot qo‘sha olasiz.');
    }

    const product = await Product.create({
      ...input,
      categoryId: input.categoryId ?? null,
    });
    res.status(201).json({ data: product });
  } catch (error) {
    next(error);
  }
});

sellerRouter.patch('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Mahsulot identifikatori noto‘g‘ri.');
    }
    const input = updateProductSchema.parse(req.body);
    const storeIds = await getOwnedStoreIds(req.authUser!.id);

    const product = await Product.findOneAndUpdate(
      { _id: id, storeId: { $in: storeIds } },
      { $set: input },
      { new: true, runValidators: true }
    ).lean();

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi yoki sizga tegishli emas.');
    }
    res.json({ data: product });
  } catch (error) {
    next(error);
  }
});

sellerRouter.delete('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Mahsulot identifikatori noto‘g‘ri.');
    }
    const storeIds = await getOwnedStoreIds(req.authUser!.id);
    const deleted = await Product.findOneAndDelete({ _id: id, storeId: { $in: storeIds } }).lean();
    if (!deleted) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }
    res.json({ data: { deleted: true } });
  } catch (error) {
    next(error);
  }
});

sellerRouter.get('/orders', async (req, res, next) => {
  try {
    const storeIds = await getOwnedStoreIds(req.authUser!.id);
    const orders = await Order.find({ 'items.storeId': { $in: storeIds } })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: orders });
  } catch (error) {
    next(error);
  }
});

sellerRouter.patch('/orders/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Buyurtma identifikatori noto‘g‘ri.');
    }
    const { status } = z
      .object({ status: z.enum(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']) })
      .parse(req.body);

    const storeIds = await getOwnedStoreIds(req.authUser!.id);
    const order = await Order.findOneAndUpdate(
      { _id: id, 'items.storeId': { $in: storeIds } },
      { $set: { status } },
      { new: true }
    ).lean();

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }
    res.json({ data: order });
  } catch (error) {
    next(error);
  }
});
