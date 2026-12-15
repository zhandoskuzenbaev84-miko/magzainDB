import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type UserRole } from '../models/User.js';

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
};

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

type JwtPayload = {
  sub?: string;
  role?: UserRole;
};

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const [scheme, token] = (req.header('authorization') ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Kirish talab qilinadi.' } });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded.sub) {
      res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Kirish tokeni yaroqsiz.' } });
      return;
    }

    const user = await User.findById(decoded.sub).select('email role fullName isActive').lean();
    if (!user || !user.isActive) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Foydalanuvchi topilmadi yoki faol emas.' } });
      return;
    }

    req.authUser = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };
    next();
  } catch {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Kirish tokeni yaroqsiz yoki muddati tugagan.' } });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Bu amal uchun ruxsat yo‘q.' } });
      return;
    }
    next();
  };
}
