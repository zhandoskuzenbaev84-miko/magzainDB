import crypto from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';

export const paymentsRouter = Router();

const webhookSchema = z.object({
  orderId: z.string().refine((val) => mongoose.isValidObjectId(val), 'Noto‘g‘ri buyurtma ID'),
  externalId: z.string().trim().min(1),
  amount: z.number().min(0),
  status: z.enum(['paid', 'failed', 'refunded']),
  idempotencyKey: z.string().trim().min(4),
});

function isValidSecret(provided: string | undefined, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

paymentsRouter.post('/webhook/:provider', async (req, res, next) => {
  try {
    const signature = req.header('x-webhook-secret');
    if (!isValidSecret(signature, env.PAYMENT_WEBHOOK_SECRET)) {
      throw new AppError(401, 'INVALID_SIGNATURE', 'Webhook imzosi noto‘g‘ri.');
    }

    const input = webhookSchema.parse(req.body);
    const existing = await Payment.findOne({ idempotencyKey: input.idempotencyKey }).lean();
    if (existing) {
      res.json({ data: existing, idempotent: true });
      return;
    }

    const order = await Order.findById(input.orderId);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Buyurtma topilmadi.');
    }
    if (input.status === 'paid' && input.amount !== order.total) {
      throw new AppError(400, 'AMOUNT_MISMATCH', 'To‘lov summasi buyurtma summasiga mos emas.');
    }

    const payment = await Payment.create({
      orderId: order._id,
      provider: req.params.provider,
      externalId: input.externalId,
      amount: input.amount,
      status: input.status,
      idempotencyKey: input.idempotencyKey,
    });

    order.paymentStatus = input.status;
    if (input.status === 'paid' && order.status === 'pending') {
      order.status = 'confirmed';
    }
    await order.save();

    res.json({ data: payment });
  } catch (error) {
    next(error);
  }
});
