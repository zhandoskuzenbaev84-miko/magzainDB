import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Order } from '../models/Order.js';
import { createOrderFromCart } from '../services/orderService.js';

export const ordersRouter = Router();

const createOrderSchema = z.object({
  paymentMethod: z.enum(['cash_on_delivery', 'online']).default('cash_on_delivery'),
  address: z.object({
    recipientName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(30),
    region: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    addressLine: z.string().trim().min(3).max(200),
  }),
});

ordersRouter.use(requireAuth);

ordersRouter.post('/', async (req, res, next) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const order = await createOrderFromCart({
      customerId: req.authUser!.id,
      addressSnapshot: input.address,
      paymentMethod: input.paymentMethod,
    });
    res.status(201).json({ data: order });
  } catch (error) {
    next(error);
  }
});

ordersRouter.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ customerId: req.authUser!.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: orders });
  } catch (error) {
    next(error);
  }
});

ordersRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'INVALID_ID', 'Buyurtma identifikatori noto‘g‘ri.');
    }
    const order = await Order.findOne({ _id: id, customerId: req.authUser!.id }).lean();
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }
    res.json({ data: order });
  } catch (error) {
    next(error);
  }
});
