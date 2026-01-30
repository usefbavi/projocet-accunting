import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

// Placeholder routes - will be implemented
router.get('/', async (req: AuthRequest, res) => {
  res.json({ success: true, data: [], message: 'Payroll module coming soon' });
});

export default router;
