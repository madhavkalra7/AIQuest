import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'aiquest_super_secret_arcade_key_123';

// Middleware to verify JWT from cookies
export interface AuthRequest extends Request {
  userId?: number;
  userRole?: string;
}

export const authenticateToken = (req: AuthRequest, res: Response, next: () => void) => {
  const token = req.cookies.token;
  if (!token) {
    res.status(401).json({ error: 'UNAUTHORIZED: TOKEN MISSING' });
    return;
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; role: string };
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch (err) {
    res.status(403).json({ error: 'FORBIDDEN: INVALID TOKEN' });
  }
};

// Sign Up Route
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, username, role, parentEmail } = req.body;
    if (!email || !password || !username) {
      res.status(400).json({ error: 'MISSING PARAMETERS' });
      return;
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(409).json({ error: 'EMAIL ALREADY REGISTERED' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        username,
        role: role || 'student',
        xp: 0,
        coins: 120,
        avatar: 'BOT-X11',
        level: 'AI Explorer'
      }
    });

    // If parent email is provided, create parent permission record
    if (role === 'student' && parentEmail) {
      const approvalToken = Math.random().toString(36).substring(2, 15);
      await prisma.parentPermission.create({
        data: {
          userId: user.id,
          parentEmail,
          approvalToken,
          approved: false
        }
      });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.status(201).json({
      message: 'AUTHENTICATION GENERATED',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        xp: user.xp,
        coins: user.coins,
        avatar: user.avatar,
        level: user.level
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

// Login Route
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'MISSING PARAMETERS' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'INVALID CREDENTIAL ACCESS' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'INVALID CREDENTIAL ACCESS' });
      return;
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      message: 'CONNECTION ESTABLISHED',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        xp: user.xp,
        coins: user.coins,
        avatar: user.avatar,
        level: user.level
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

// Logout Route
router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('token');
  res.json({ message: 'TERMINAL CONTEXT DISCONNECTED' });
});

// Get Current User Profile
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) {
      res.status(404).json({ error: 'USER INSTANCE NOT FOUND' });
      return;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        xp: user.xp,
        coins: user.coins,
        avatar: user.avatar,
        level: user.level
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

export default router;
