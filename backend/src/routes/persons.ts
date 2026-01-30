import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

const personSchema = z.object({
  type: z.enum(['CUSTOMER', 'SUPPLIER', 'EMPLOYEE', 'OTHER']),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  companyName: z.string().optional(),
  nationalId: z.string().optional(),
  taxId: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
});

// Get all persons
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { type, search } = req.query;
    const tenantId = req.user!.tenantId;

    const where: any = { tenantId };
    if (type) where.type = type;
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { companyName: { contains: search as string, mode: 'insensitive' } },
        { nationalId: { contains: search as string } },
      ];
    }

    const persons = await prisma.person.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: persons });
  } catch (error) {
    next(error);
  }
});

// Get person by ID
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const person = await prisma.person.findFirst({
      where: { id, tenantId },
      include: {
        accounts: {
          include: { account: true }
        }
      }
    });

    if (!person) {
      throw new AppError('شخص یافت نشد', 404);
    }

    res.json({ success: true, data: person });
  } catch (error) {
    next(error);
  }
});

// Create person
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = personSchema.parse(req.body);
    const tenantId = req.user!.tenantId;

    const person = await prisma.person.create({
      data: {
        ...data,
        tenantId,
      }
    });

    res.status(201).json({ success: true, data: person });
  } catch (error) {
    next(error);
  }
});

// Update person
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = personSchema.parse(req.body);
    const tenantId = req.user!.tenantId;

    const person = await prisma.person.findFirst({
      where: { id, tenantId }
    });

    if (!person) {
      throw new AppError('شخص یافت نشد', 404);
    }

    const updated = await prisma.person.update({
      where: { id },
      data,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// Delete person
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const person = await prisma.person.findFirst({
      where: { id, tenantId }
    });

    if (!person) {
      throw new AppError('شخص یافت نشد', 404);
    }

    await prisma.person.delete({ where: { id } });

    res.json({ success: true, message: 'شخص با موفقیت حذف شد' });
  } catch (error) {
    next(error);
  }
});

export default router;
