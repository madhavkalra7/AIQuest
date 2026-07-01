import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'aiquest_super_secret_arcade_key_123';

export interface AuthRequest extends Request {
  userId?: string;     // The MongoDB User document ID
  userRole?: string;
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'UNAUTHORIZED: ACCESS TOKEN REQUIRED' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    let userId: string;
    let userRole: string;

    try {
      // 1. Try local JWT token verification
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: string };
      userId = decoded.userId;
      userRole = decoded.role;
    } catch (localJwtErr) {
      // 2. Fallback to Clerk verify
      try {
        const clerkClient = require('@clerk/clerk-sdk-node').createClerkClient({ 
          secretKey: process.env.CLERK_SECRET_KEY || '' 
        });
        const decoded = await clerkClient.verifyToken(token);
        const dbUser = await User.findOne({ clerkId: decoded.sub });
        if (!dbUser) {
          res.status(401).json({ error: 'UNAUTHORIZED: LOCAL USER DATABASE ROW MISSING' });
          return;
        }
        userId = dbUser._id.toString();
        userRole = dbUser.role;
      } catch (clerkErr) {
        // If both verify methods fail, raise forbidden error
        res.status(403).json({ error: 'FORBIDDEN: INVALID JWT OR CLERK SESSION' });
        return;
      }
    }

    req.userId = userId;
    req.userRole = userRole;
    next();
  } catch (err: any) {
    res.status(403).json({ error: `FORBIDDEN: INVALID SESSION (${err.message})` });
  }
};
