import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const connStr = process.env.DATABASE_URL || '';
    if (!connStr) {
      console.error('DATABASE_URL IS MISSING IN .ENV CONFIGS');
      process.exit(1);
    }
    const conn = await mongoose.connect(connStr);
    console.log(`=========================================`);
    console.log(` MONGODB DATABASE CONNECTED              `);
    console.log(` HOST: ${conn.connection.host}           `);
    console.log(`=========================================`);
  } catch (error) {
    console.error('ERROR ESTABLISHING MONGODB CONNECTION:', error);
    process.exit(1);
  }
};
