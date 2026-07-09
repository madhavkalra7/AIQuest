import { Router } from 'express';
import crypto from 'crypto';
import Waitlist from '../models/Waitlist';
import { sendMail } from '../email/transporter';
import { confirmTemplate, launchTemplate } from '../email/templates';

const router = Router();

// POST /api/waitlist — join the waitlist
router.post('/', async (req, res) => {
  try {
    const { name, email, country, age } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name is required.' });
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'A valid email is required.' });
    }
    if (!country || typeof country !== 'string') {
      return res.status(400).json({ message: 'Country is required.' });
    }
    const ageNum = Number(age);
    if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
      return res.status(400).json({ message: 'Age must be between 1 and 120.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await Waitlist.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(200).json({
        success: true,
        alreadyJoined: true,
        position: existing.position,
        email: existing.email,
        message: 'You are already on the waitlist.',
      });
    }

    const confirmToken = crypto.randomBytes(24).toString('hex');
    const doc = new Waitlist({
      name: name.trim(),
      email: normalizedEmail,
      country,
      age: ageNum,
      confirmToken,
      confirmed: false,
    });
    await doc.save();

    // Position = count of signups up to and including this one.
    const position = await Waitlist.countDocuments({ createdAt: { $lte: doc.createdAt } });
    doc.position = position;
    await doc.save();

    const base = process.env.FRONTEND_URL || 'http://localhost:5174';
    const confirmUrl = `${base}/confirm?token=${confirmToken}`;
    try {
      await sendMail({
        to: normalizedEmail,
        subject: "You're on the AIQuest waitlist! 🚀",
        html: confirmTemplate({ name: doc.name, position, confirmUrl }),
      });
    } catch (mailErr) {
      console.error('[waitlist] confirmation email failed:', mailErr);
      // Still count the signup even if mail fails.
    }

    return res.status(201).json({
      success: true,
      position,
      email: normalizedEmail,
    });
  } catch (err: any) {
    if (err && err.code === 11000) {
      return res.status(200).json({
        success: true,
        alreadyJoined: true,
        position: 0,
        email: (req.body?.email || '').toLowerCase(),
        message: 'You are already on the waitlist.',
      });
    }
    console.error('[waitlist] join error:', err);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// GET /api/waitlist/count — total signups (for the live counter)
router.get('/count', async (_req, res) => {
  try {
    const count = await Waitlist.countDocuments();
    return res.json({ count });
  } catch (err) {
    console.error('[waitlist] count error:', err);
    return res.status(500).json({ message: 'Could not load count.' });
  }
});

// GET /api/waitlist/confirm?token=... — double opt-in confirmation
router.get('/confirm', async (req, res) => {
  const token = req.query.token;
  if (!token || typeof token !== 'string') {
    return res.status(400).send('Missing confirmation token.');
  }
  const doc = await Waitlist.findOne({ confirmToken: token });
  if (!doc) {
    return res.status(404).send('Invalid or expired token.');
  }
  if (!doc.confirmed) {
    doc.confirmed = true;
    doc.confirmToken = undefined;
    await doc.save();
  }
  const base = process.env.FRONTEND_URL || 'http://localhost:5174';
  return res.redirect(`${base}/?confirmed=1`);
});

// POST /api/waitlist/broadcast — send the launch email to all confirmed subscribers
router.post('/broadcast', async (req, res) => {
  const auth = req.headers['x-admin-key'];
  if (!auth || auth !== process.env.ADMIN_KEY) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  try {
    const subs = await Waitlist.find({ confirmed: true });
    const batchSize = 50;
    let sent = 0;
    for (let i = 0; i < subs.length; i += batchSize) {
      const batch = subs.slice(i, i + batchSize);
      await Promise.all(
        batch.map((s) =>
          sendMail({
            to: s.email,
            subject: 'AIQuest is live! 🚀',
            html: launchTemplate({ name: s.name }),
          }).then(() => {
            sent++;
          }).catch((e) => console.error(`[waitlist] launch mail failed for ${s.email}:`, e))
        )
      );
    }
    return res.json({ success: true, sent, total: subs.length });
  } catch (err) {
    console.error('[waitlist] broadcast error:', err);
    return res.status(500).json({ message: 'Broadcast failed.' });
  }
});

export default router;
