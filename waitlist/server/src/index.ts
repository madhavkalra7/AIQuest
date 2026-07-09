import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import { connectDB } from './db';
import waitlistRoutes from './routes/waitlist';

const app = express();
const PORT = Number(process.env.PORT) || 6001;

connectDB();

app.use(
  cors({
    origin: [process.env.FRONTEND_URL || 'http://localhost:5174', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json());

// Serve static assets from the waitlist frontend's public folder
app.use(express.static(path.join(__dirname, '../../frontend/public')));

app.get('/health', (_req, res) => {
  res.json({ status: 'AIQUEST WAITLIST ONLINE' });
});

app.use('/api/waitlist', waitlistRoutes);

app.listen(PORT, () => {
  console.log('=========================================');
  console.log(' AIQUEST WAITLIST SERVER ONLINE          ');
  console.log(` LISTENING ON PORT: ${PORT}              `);
  console.log('=========================================');
});
