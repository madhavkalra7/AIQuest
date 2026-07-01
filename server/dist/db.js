"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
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
