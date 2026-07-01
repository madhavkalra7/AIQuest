"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateClerkToken = void 0;
const clerk_sdk_node_1 = require("@clerk/clerk-sdk-node");
const User_1 = __importDefault(require("../models/User"));
const secretKey = process.env.CLERK_SECRET_KEY || '';
const clerkClient = (0, clerk_sdk_node_1.createClerkClient)({ secretKey });
const authenticateClerkToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'UNAUTHORIZED: ACCESS TOKEN REQUIRED' });
        return;
    }
    const token = authHeader.split(' ')[1];
    try {
        // Verify the Clerk JWT token
        const decoded = await clerkClient.verifyToken(token);
        const clerkId = decoded.sub; // holds the Clerk user ID (e.g., user_2b1...)
        // Sync validation: retrieve corresponding database User record
        const dbUser = await User_1.default.findOne({ clerkId });
        if (!dbUser) {
            res.status(401).json({ error: 'UNAUTHORIZED: LOCAL USER DATABASE ROW MISSING' });
            return;
        }
        req.clerkId = clerkId;
        req.userId = dbUser._id.toString();
        req.userRole = dbUser.role;
        next();
    }
    catch (err) {
        res.status(403).json({ error: `FORBIDDEN: INVALID CLERK SESSION (${err.message})` });
    }
};
exports.authenticateClerkToken = authenticateClerkToken;
