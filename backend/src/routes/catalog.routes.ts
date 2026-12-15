import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Store } from '../models/Store.js';

export const catalogRouter = Router();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  categoryId: z.string().optional(),
  storeId: z.string().optional(),
  q: z.string().trim().max(100).optional(),
});

catalogRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select('_id parentId name slug')
      .sort({ 'name.uz': 1 })
      .lean();
    res.json({ data: categories });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/products', async (req, res, next) => {
  try {
    const { page, limit, categoryId, storeId, q } = listProductsQuerySchema.parse(req.query);
    const activeStores = await Store.find({ status: 'active' }).select('_id').lean();
    const activeStoreIds = activeStores.map((store) => store._id);

    const filter: Record<string, unknown> = {
      status: 'active',
      stockQuantity: { $gt: 0 },
      storeId: { $in: activeStoreIds },
    };

    if (categoryId) {
      if (!mongoose.isValidObjectId(categoryId)) {
        throw new AppError(400, 'INVALID_ID', 'Kategoriya identifikatori noto‘g‘ri.');
      }
      filter.categoryId = categoryId;
    }

    if (storeId) {
      if (!mongoose.isValidObjectId(storeId)) {
        throw new AppError(400, 'INVALID_ID', 'Do‘kon identifikatori noto‘g‘ri.');
      }
      const isAllowed = activeStoreIds.some((id) => id.toString() === storeId);
      filter.storeId = isAllowed ? storeId : null;
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ 'name.uz': regex }, { 'name.ru': regex }, { 'name.en': regex }];
    }

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(filter)
        .select('storeId categoryId name description sku price currency stockQuantity images createdAt')
        .populate('storeId', 'name slug')
        .populate('categoryId', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      data: products,
      pagination: { page, limit, total },
    });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Mahsulot identifikatori noto‘g‘ri.');
    }

    const product = await Product.findOne({ _id: id, status: 'active' })
      .populate('storeId', 'name slug status')
      .populate('categoryId', 'name slug')
      .lean();

    const populatedStore = product?.storeId as unknown as { status?: string } | null;
    if (!product || populatedStore?.status !== 'active') {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Mahsulot topilmadi.');
    }

    res.json({ data: product });
  } catch (error) {
    next(error);
  }
});
