import { Router } from 'express';
import { imageUpload } from '../config/upload.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export const uploadsRouter = Router();

uploadsRouter.post(
  '/image',
  requireAuth,
  requireRole('seller', 'admin'),
  imageUpload.single('image'),
  (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'FILE_REQUIRED', 'Rasm fayli yuborilmadi.');
    }

    res.status(201).json({
      data: {
        filename: req.file.filename,
        url: `/uploads/${req.file.filename}`,
        size: req.file.size,
        mimeType: req.file.mimetype,
      },
    });
  }
);
