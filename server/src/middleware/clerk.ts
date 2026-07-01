import { Request, Response, NextFunction } from 'express';
import { createClerkClient } from '@clerk/clerk-sdk-node';
import User from '../models/User';

const secretKey = process.env.CLERK_SECRET_KEY || '';
const clerkClient = createClerkClient({ secretKey });

export interface ClerkAuthRequest extends Request {
  userId?: string;     // The MongoDB User document ID
  clerkId?: string;    // The Clerk user ID
  userRole?: string;
}

export const authenticateClerkToken = async (
  req: ClerkAuthRequest,
  res: Response,
  next: NextFunction
) => {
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
    const dbUser = await User.findOne({ clerkId });
    if (!dbUser) {
      res.status(401).json({ error: 'UNAUTHORIZED: LOCAL USER DATABASE ROW MISSING' });
      return;
    }

    req.clerkId = clerkId;
    req.userId = dbUser._id.toString();
    req.userRole = dbUser.role;
    next();
  } catch (err: any) {
    res.status(403).json({ error: `FORBIDDEN: INVALID CLERK SESSION (${err.message})` });
  }
};
