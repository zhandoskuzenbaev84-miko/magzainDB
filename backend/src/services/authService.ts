import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { Store } from '../models/Store.js';
import { User, type UserRole } from '../models/User.js';

function signAccessToken(userId: string, role: UserRole): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, options);
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'store'}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: 'customer' | 'seller';
  storeName?: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() }).lean();
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'Bu email bilan foydalanuvchi allaqachon ro‘yxatdan o‘tgan.');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash,
    role: input.role,
  });

  if (input.role === 'seller') {
    const storeName = input.storeName?.trim() || `${input.fullName} do‘koni`;
    await Store.create({
      ownerId: user._id,
      name: storeName,
      slug: slugify(storeName),
      status: 'pending',
    });
  }

  const accessToken = signAccessToken(user._id.toString(), user.role);
  return {
    accessToken,
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? '',
      role: user.role,
    },
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email yoki parol noto‘g‘ri.');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email yoki parol noto‘g‘ri.');
  }

  const accessToken = signAccessToken(user._id.toString(), user.role);
  return {
    accessToken,
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? '',
      role: user.role,
    },
  };
}
