import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '..', '..', 'client', 'dist');
const clientIndexHtml = path.join(clientDistDir, 'index.html');

function parseAllowedOrigins() {
  const raw =
    process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = parseAllowedOrigins();

app.use(
  cors({
    origin(requestOrigin, callback) {
      if (!requestOrigin || allowedOrigins.includes('*')) {
        return callback(null, true);
      }

      const normalized = requestOrigin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      return callback(new Error(`Origin not allowed by CORS: ${requestOrigin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

app.use('/api', apiRoutes);

const shouldServeClient =
  process.env.SERVE_CLIENT === 'true' ||
  (process.env.NODE_ENV === 'production' && process.env.SERVE_CLIENT !== 'false');

if (shouldServeClient && fs.existsSync(clientIndexHtml)) {
  app.use(express.static(clientDistDir));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(clientIndexHtml);
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
