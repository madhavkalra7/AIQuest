import { Router, Response } from 'express';
import prisma from '../db';
import { AuthRequest, authenticateToken } from './auth';

const router = Router();

// GET all projects for active student user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      where: { ownerId: req.userId },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ projects });
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

// POST to save or update project config
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id, title, config } = req.body;
    if (!title || !config) {
      res.status(400).json({ error: 'MISSING PARAMETERS: TITLE AND CONFIG ARE REQUIRED' });
      return;
    }

    if (id) {
      // Update existing project
      const existing = await prisma.project.findFirst({
        where: { id: Number(id), ownerId: req.userId }
      });
      if (!existing) {
        res.status(404).json({ error: 'PROJECT NOT FOUND OR ACCESS DENIED' });
        return;
      }

      const updated = await prisma.project.update({
        where: { id: Number(id) },
        data: { title, config }
      });

      res.json({ message: 'PROJECT UPDATED', project: updated });
    } else {
      // Create new project
      if (!req.userId) {
        res.status(401).json({ error: 'UNAUTHORIZED: MISSING OWNER' });
        return;
      }

      const created = await prisma.project.create({
        data: {
          title,
          config,
          ownerId: req.userId
        }
      });

      res.status(201).json({ message: 'PROJECT GENERATED', project: created });
    }
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

// DELETE a project
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    const existing = await prisma.project.findFirst({
      where: { id: projectId, ownerId: req.userId }
    });

    if (!existing) {
      res.status(404).json({ error: 'PROJECT NOT FOUND OR ACCESS DENIED' });
      return;
    }

    await prisma.project.delete({ where: { id: projectId } });
    res.json({ message: 'PROJECT DELETED' });
  } catch (error) {
    res.status(500).json({ error: 'DATABASE ERROR' });
  }
});

export default router;
