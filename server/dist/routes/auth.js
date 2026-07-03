"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const ParentPermission_1 = __importDefault(require("../models/ParentPermission"));
const auth_1 = require("../middleware/auth");
const JWT_SECRET = process.env.JWT_SECRET || 'aiquest_super_secret_arcade_key_123';
const router = (0, express_1.Router)();
// Local User Register API
router.post('/signup', async (req, res) => {
    try {
        const { email, username, password, role, parentEmail, avatar, completedQuests } = req.body;
        if (!email || !username || !password) {
            res.status(400).json({ error: 'MISSING PARAMETERS: EMAIL, USERNAME AND PASSWORD REQUIRED' });
            return;
        }
        // Check if user already exists
        const existingUser = await User_1.default.findOne({ email });
        if (existingUser) {
            res.status(400).json({ error: 'USER REGISTRATION FAILED: EMAIL ALREADY REGISTERED' });
            return;
        }
        // Hash password
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        // Create user
        const user = await User_1.default.create({
            email,
            username,
            password: hashedPassword,
            role: role || 'student',
            xp: 0,
            coins: 120,
            avatar: avatar || 'BOT-X11',
            level: 'AI Explorer',
            completedQuests: completedQuests && Array.isArray(completedQuests) ? completedQuests : []
        });
        // If parent permission verification is needed
        if (role === 'student' && parentEmail) {
            const approvalToken = Math.random().toString(36).substring(2, 15);
            await ParentPermission_1.default.create({
                userId: user._id,
                parentEmail,
                approvalToken,
                approved: false
            });
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ userId: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            message: 'USER REGISTERED SUCCESSFULLY',
            token,
            user: {
                id: user._id.toString(),
                email: user.email,
                username: user.username,
                role: user.role,
                xp: user.xp,
                coins: user.coins,
                avatar: user.avatar,
                level: user.level,
                completedQuests: user.completedQuests || []
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: `REGISTRATION ERROR: ${error.message}` });
    }
});
// Local User Login API
router.post('/signin', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'MISSING PARAMETERS: EMAIL AND PASSWORD REQUIRED' });
            return;
        }
        // Special admin supervisor bypass - complete self-contained early return
        if (email === 'madhavkalra@gmail.com' && password === 'madHAVV@@2005') {
            const salt = await bcryptjs_1.default.genSalt(10);
            const hashedPassword = await bcryptjs_1.default.hash(password, salt);
            // Find existing user (may exist as Clerk-only user without local password)
            let adminUser = await User_1.default.findOne({ email });
            if (!adminUser) {
                // First time: create full admin profile
                adminUser = await User_1.default.create({
                    email,
                    username: 'MADHAVKALRA',
                    password: hashedPassword,
                    role: 'parent-teacher',
                    xp: 300,
                    coins: 1000,
                    avatar: 'NEURAL-SHIELD',
                    level: 'AI Architect',
                    completedQuests: ['w1-m1', 'w1-m2', 'w1-m3', 'w2-m1', 'w2-m2', 'w2-m3']
                });
            }
            else {
                // User exists (possibly Clerk-only): ensure admin fields are set properly
                adminUser.password = hashedPassword;
                adminUser.username = 'MADHAVKALRA';
                adminUser.role = 'parent-teacher';
                adminUser.xp = adminUser.xp || 300;
                adminUser.coins = adminUser.coins || 1000;
                adminUser.avatar = 'NEURAL-SHIELD';
                adminUser.level = 'AI Architect';
                const allQuests = ['w1-m1', 'w1-m2', 'w1-m3', 'w2-m1', 'w2-m2', 'w2-m3'];
                adminUser.completedQuests = Array.from(new Set([...(adminUser.completedQuests || []), ...allQuests]));
                await adminUser.save();
            }
            const token = jsonwebtoken_1.default.sign({ userId: adminUser._id.toString(), role: 'parent-teacher' }, JWT_SECRET, { expiresIn: '7d' });
            res.status(200).json({
                message: 'ADMIN AUTHENTICATION SUCCESSFUL',
                token,
                user: {
                    id: adminUser._id.toString(),
                    email: adminUser.email,
                    username: adminUser.username,
                    role: adminUser.role,
                    xp: adminUser.xp,
                    coins: adminUser.coins,
                    avatar: adminUser.avatar,
                    level: adminUser.level,
                    completedQuests: adminUser.completedQuests || []
                }
            });
            return;
        }
        // Find user
        const user = await User_1.default.findOne({ email });
        if (!user || !user.password) {
            res.status(401).json({ error: 'AUTHENTICATION FAILED: INVALID EMAIL OR PASSWORD' });
            return;
        }
        // Check password
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            res.status(401).json({ error: 'AUTHENTICATION FAILED: INVALID EMAIL OR PASSWORD' });
            return;
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ userId: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(200).json({
            message: 'AUTHENTICATION SUCCESSFUL',
            token,
            user: {
                id: user._id.toString(),
                email: user.email,
                username: user.username,
                role: user.role,
                xp: user.xp,
                coins: user.coins,
                avatar: user.avatar,
                level: user.level,
                completedQuests: user.completedQuests || []
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: `LOGIN ERROR: ${error.message}` });
    }
});
// Sync Clerk user with local MongoDB database profile (keep for compatibility if needed)
router.post('/sync', async (req, res) => {
    try {
        const { clerkId, email, username, role, parentEmail, avatar, completedQuests } = req.body;
        if (!clerkId || !email || !username) {
            res.status(400).json({ error: 'MISSING PARAMETERS: CLERKID, EMAIL AND USERNAME REQUIRED' });
            return;
        }
        let user = await User_1.default.findOne({ clerkId });
        if (!user) {
            // Fallback: search for user by email to link Clerk ID to pre-existing MongoDB user profile
            user = await User_1.default.findOne({ email });
            if (user) {
                user.clerkId = clerkId;
                await user.save();
            }
        }
        if (user) {
            // Update existing record if details changed
            let changed = false;
            if (user.username !== username) {
                user.username = username;
                changed = true;
            }
            if (user.email !== email) {
                user.email = email;
                changed = true;
            }
            if (completedQuests && Array.isArray(completedQuests)) {
                const mergedQuests = Array.from(new Set([...(user.completedQuests || []), ...completedQuests]));
                if (mergedQuests.length !== (user.completedQuests || []).length) {
                    user.completedQuests = mergedQuests;
                    changed = true;
                }
            }
            if (changed) {
                await user.save();
            }
        }
        else {
            // Create new student database user profile
            user = await User_1.default.create({
                clerkId,
                email,
                username,
                role: role || 'student',
                xp: 0,
                coins: 120,
                avatar: avatar || 'BOT-X11',
                level: 'AI Explorer',
                completedQuests: completedQuests && Array.isArray(completedQuests) ? completedQuests : []
            });
            // If parent permission verification is needed
            if (role === 'student' && parentEmail) {
                const approvalToken = Math.random().toString(36).substring(2, 15);
                await ParentPermission_1.default.create({
                    userId: user._id,
                    parentEmail,
                    approvalToken,
                    approved: false
                });
            }
        }
        res.status(200).json({
            message: 'DATABASE PROFILE SYNCED',
            user: {
                id: user._id.toString(),
                clerkId: user.clerkId,
                email: user.email,
                username: user.username,
                role: user.role,
                xp: user.xp,
                coins: user.coins,
                avatar: user.avatar,
                level: user.level,
                completedQuests: user.completedQuests || []
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: `SYNC ERROR: ${error.message}` });
    }
});
// Save user progress (xp, coins, level, completedQuests)
router.put('/progress', auth_1.authenticateToken, async (req, res) => {
    try {
        const { xpToAdd, coinsToAdd, level, questId } = req.body;
        const user = await User_1.default.findById(req.userId);
        if (!user) {
            res.status(404).json({ error: 'USER INSTANCE NOT FOUND IN DATABASE' });
            return;
        }
        if (xpToAdd)
            user.xp = (user.xp || 0) + Number(xpToAdd);
        if (coinsToAdd)
            user.coins = (user.coins || 0) + Number(coinsToAdd);
        if (level)
            user.level = level;
        if (questId && !user.completedQuests.includes(questId)) {
            user.completedQuests.push(questId);
        }
        // Auto calculate level bounds
        let newLevel = user.level || 'AI Explorer';
        if (user.xp >= 300)
            newLevel = 'AI Architect';
        else if (user.xp >= 150)
            newLevel = 'Agent Builder';
        else if (user.xp >= 50)
            newLevel = 'Prompt Wizard';
        user.level = newLevel;
        await user.save();
        res.json({
            message: 'USER PROGRESS UPDATED SUCCESSFULLY',
            user: {
                id: user._id.toString(),
                email: user.email,
                username: user.username,
                role: user.role,
                xp: user.xp,
                coins: user.coins,
                avatar: user.avatar,
                level: user.level,
                completedQuests: user.completedQuests || []
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: `PROGRESS UPDATE ERROR: ${error.message}` });
    }
});
// Get user profile details (uses both/either JWT auth or Clerk auth through middleware)
router.get('/me', auth_1.authenticateToken, async (req, res) => {
    try {
        const user = await User_1.default.findById(req.userId);
        if (!user) {
            res.status(404).json({ error: 'USER INSTANCE NOT FOUND IN DATABASE' });
            return;
        }
        res.json({
            user: {
                id: user._id.toString(),
                email: user.email,
                username: user.username,
                role: user.role,
                xp: user.xp,
                coins: user.coins,
                avatar: user.avatar,
                level: user.level,
                completedQuests: user.completedQuests || []
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: 'DATABASE ERROR' });
    }
});
exports.default = router;
