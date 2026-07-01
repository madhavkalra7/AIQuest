import { Router, Request, Response } from 'express';
import User from '../models/User';
import ParentPermission from '../models/ParentPermission';
import { ClerkAuthRequest, authenticateClerkToken } from '../middleware/clerk';

const router = Router();

// Sync Clerk user with local MongoDB database profile
router.post('/sync', async (req: Request, res: Response) => {
  try {
    const { clerkId, email, username, role, parentEmail, avatar, completedQuests } = req.body;
    if (!clerkId || !email || !username) {
      res.status(400).json({ error: 'MISSING PARAMETERS: CLERKID, EMAIL AND USERNAME REQUIRED' });
      return;
    }

    let user = await User.findOne({ clerkId });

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
    } else {
      // Create new student database user profile
      user = await User.create({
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
        await ParentPermission.create({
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
  } catch (error: any) {
    res.status(500).json({ error: `SYNC ERROR: ${error.message}` });
  }
});

// Get user profile details
router.get('/me', authenticateClerkToken, async (req: ClerkAuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ error: 'USER INSTANCE NOT FOUND IN DATABASE' });
      return;
    }

    res.json({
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
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

export default router;
