import mongoose from 'mongoose';
import dns from 'dns';

// Fix for Node.js DNS resolution issues on Windows/VPNs when getServers() returns loopback
try {
  const dnsServers = dns.getServers();
  if (dnsServers.length === 0 || dnsServers.every(ip => ip === '127.0.0.1' || ip === '::1')) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  }
} catch (dnsErr) {
  console.warn('Warning: Could not configure fallback DNS servers:', dnsErr);
}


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
