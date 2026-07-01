"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const UserSchema = new mongoose_1.Schema({
    clerkId: { type: String, unique: true, sparse: true, index: true },
    password: { type: String },
    email: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    role: { type: String, default: 'student' },
    xp: { type: Number, default: 0 },
    coins: { type: Number, default: 120 },
    avatar: { type: String, default: 'BOT-X11' },
    level: { type: String, default: 'AI Explorer' },
    completedQuests: { type: [String], default: [] }
}, { timestamps: true });
exports.default = (0, mongoose_1.model)('User', UserSchema);
