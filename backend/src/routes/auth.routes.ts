import { Router } from 'express';
import { z } from 'zod';
import { authLimiter } from '../middleware/rateLimit.js';
import { loginUser, registerUser } from '../services/authService.js';

export const authRouter = Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(6).max(128),
  role: z.enum(['customer', 'seller']).default('customer'),
  storeName: z.string().trim().min(2).max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input);
    res.status(201).json({ data: result });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    res.json({ data: result });
  } catch (error) {
    next(error);
  }
});
