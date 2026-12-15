import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { uploadDirPath } from './env.js';
import { AppError } from '../middleware/errorHandler.js';

fs.mkdirSync(uploadDirPath, { recursive: true });

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDirPath);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] ?? '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Faqat JPG, PNG yoki WEBP rasm yuklash mumkin.'));
      return;
    }
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext && !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      cb(new AppError(400, 'INVALID_FILE_EXTENSION', 'Rasm kengaytmasi yaroqsiz.'));
      return;
    }
    cb(null, true);
  },
});
