import { Router, Response } from 'express';
import { createHmac, randomBytes } from 'crypto';
import { AuthRequest, authenticateToken } from '../middleware/auth';
import User from '../models/User';

const router = Router();

router.post('/handoff', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  const secret = process.env.AIQUEST_HANDOFF_SECRET;
  if (!secret || secret.length < 32) {
    res.status(503).json({ error: 'GENETIX HANDOFF IS NOT CONFIGURED' });
    return;
  }
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(401).json({ error: 'AIQUEST ACCOUNT NOT FOUND' });
      return;
    }
    const isSupervisor = user.email.trim().toLowerCase() === 'madhavkalra2005@gmail.com';
    if (!isSupervisor && !user.completedQuests.includes('w5-m3')) {
      res.status(403).json({ error: 'COMPLETE WORLD 5 TO ENTER WORLD 6' });
      return;
    }
    const payload = {
      iss: 'aiquest', aud: 'genetix-world6', sub: user._id.toString(),
      name: user.username || 'Explorer', jti: randomBytes(16).toString('hex'),
      exp: Math.floor(Date.now() / 1000) + 90,
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', secret).update(body).digest('base64url');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ticket: `${body}.${signature}` });
  } catch {
    res.status(500).json({ error: 'GENETIX HANDOFF FAILED' });
  }
});

export default router;
