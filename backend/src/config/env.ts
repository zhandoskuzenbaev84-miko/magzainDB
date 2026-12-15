import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

// Load backend/.env first if present, then fallback to project root ../.env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const originListSchema = z
  .string()
  .default('http://localhost:3000')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  )
  .refine(
    (origins) => origins.length > 0 && origins.every((origin) => z.string().url().safeParse(origin).success),
    { message: 'FRONTEND_ORIGIN yaroqli URL(lar) ro‘yxati bo‘lishi kerak.' }
  );

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: originListSchema,
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/marketplace'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET kamida 16 belgidan iborat bo‘lishi kerak.').default('dev-local-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  PAYMENT_WEBHOOK_SECRET: z.string().min(8).default('dev-webhook-secret-change-me'),
  UPLOAD_DIR: z.string().min(1).default('uploads'),
});

export const env = envSchema.parse(process.env);
export const uploadDirPath = path.resolve(process.cwd(), env.UPLOAD_DIR);
