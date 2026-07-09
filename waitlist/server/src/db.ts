import mongoose from 'mongoose';

let connected = false;

export async function connectDB(): Promise<void> {
  if (connected) return;
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    console.error('[waitlist] DATABASE_URL is missing — exiting.');
    process.exit(1);
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  connected = true;
  console.log('[waitlist] MongoDB connected');
}
