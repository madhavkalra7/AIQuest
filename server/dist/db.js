"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const dns_1 = __importDefault(require("dns"));
// Fix for Node.js DNS resolution issues on Windows/VPNs when getServers() returns loopback
try {
    const dnsServers = dns_1.default.getServers();
    if (dnsServers.length === 0 || dnsServers.every(ip => ip === '127.0.0.1' || ip === '::1')) {
        dns_1.default.setServers(['1.1.1.1', '8.8.8.8']);
    }
}
catch (dnsErr) {
    console.warn('Warning: Could not configure fallback DNS servers:', dnsErr);
}
const connectDB = async () => {
    try {
        const connStr = process.env.DATABASE_URL || '';
        if (!connStr) {
            console.error('DATABASE_URL IS MISSING IN .ENV CONFIGS');
            process.exit(1);
        }
        const conn = await mongoose_1.default.connect(connStr);
        console.log(`=========================================`);
        console.log(` MONGODB DATABASE CONNECTED              `);
        console.log(` HOST: ${conn.connection.host}           `);
        console.log(`=========================================`);
    }
    catch (error) {
        console.error('ERROR ESTABLISHING MONGODB CONNECTION:', error);
        process.exit(1);
    }
};
exports.connectDB = connectDB;
