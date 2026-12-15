import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { User } from '../models/User.js';

export const meRouter = Router();

const addressSchema = z.object({
  label: z.string().trim().max(60).optional(),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  region: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  addressLine: z.string().trim().min(3).max(200),
  isDefault: z.boolean().optional(),
});

const updateMeSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  addresses: z.array(addressSchema).max(10).optional(),
});

meRouter.use(requireAuth);

meRouter.get('/', async (req, res, next) => {
  try {
    const user = await User.findById(req.authUser!.id)
      .select('fullName email phone role addresses createdAt')
      .lean();
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Foydalanuvchi topilmadi.');
    }
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
});

meRouter.patch('/', async (req, res, next) => {
  try {
    const input = updateMeSchema.parse(req.body);
    const updated = await User.findByIdAndUpdate(
      req.authUser!.id,
      { $set: input },
      { new: true, runValidators: true }
    )
      .select('fullName email phone role addresses createdAt')
      .lean();

    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});
