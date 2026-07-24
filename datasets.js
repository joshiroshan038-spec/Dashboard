import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { datasetsRouter } from './routes/datasets.js';
import { shareRouter } from './routes/share.js';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5500').split(',').map((s) => s.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '25mb' })); // raw dataset rows can be large; tune per your data size

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRouter);
app.use('/api/datasets', datasetsRouter);
app.use('/api/share', shareRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
