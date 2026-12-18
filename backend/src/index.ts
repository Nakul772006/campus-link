import cors from 'cors';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { redirectToOriginalUrl } from './controllers/linkController';
import linkRoutes from './routes/linkRoutes';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const DB_STATUS_MAP: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

// Trust reverse proxy headers (e.g., Azure App Service) when building shortUrl.
app.set('trust proxy', true);

app.use(
  cors({
    origin: FRONTEND_URL,
  })
);
app.use(express.json());

const healthPayload = {
  status: 'ok',
  message: 'CampusLink Backend Running',
};

app.get('/', (_req: Request, res: Response) => {
  res.json(healthPayload);
});

app.get('/api/health', (_req: Request, res: Response) => {
  const dbStatus = DB_STATUS_MAP[mongoose.connection.readyState] ?? 'unknown';

  res.json({
    ...healthPayload,
    dbStatus,
  });
});

// Mount /api routes before /:code so API endpoints are never treated as short codes.
app.use('/api', linkRoutes);
app.get('/:code', redirectToOriginalUrl);

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  void connectDB();
});
