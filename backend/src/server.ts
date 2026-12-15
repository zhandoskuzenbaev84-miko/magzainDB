import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDatabase } from './config/db.js';
import { env, uploadDirPath } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { apiRouter } from './routes/index.js';

const app = express();

// Render / reverse proxy ortida express-rate-limit to'g'ri IP olishi uchun
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (_req, res) => res.json({ status: 'ok', service: 'marketplace-api' }));
app.use('/uploads', express.static(uploadDirPath));
app.use('/api/v1', apiLimiter, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap() {
  await connectDatabase();
  app.listen(env.PORT, () => {
    console.log(`Marketplace API ${env.PORT}-portda ishlayapti (MongoDB ulangan)`);
  });
}

bootstrap().catch((error) => {
  console.error('Serverni ishga tushirishda xatolik:', error);
  process.exit(1);
});
