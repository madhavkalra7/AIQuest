import { Router, Request, Response } from 'express';
import { generateGame, StudioInputError, validateStudioRequest } from '../studio/generator';
import { createRateLimiter } from '../utils/rateLimit';

const router = Router();
const limited = createRateLimiter(6, 60_000);

router.post('/generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const request = validateStudioRequest(req.body);
    if (limited(req.ip || 'unknown')) {
      res.status(429).json({ error: 'THE STUDIO IS BUSY. TRY AGAIN IN A MINUTE.' });
      return;
    }
    res.json({ game: await generateGame(request) });
  } catch (err) {
    if (err instanceof StudioInputError) {
      res.status(400).json({ error: err.message });
      return;
    }
    console.error('[studio] generate failed:', err);
    res.status(500).json({ error: 'COULD NOT BUILD THE GAME. PLEASE TRY AGAIN.' });
  }
});

export default router;
