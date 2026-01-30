import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

const companySchema = z.object({
  name: z.string().min(1, 'نام شرکت الزامی است'),
  code: z.string().optional(),
  taxId: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
});

// Get all companies
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { search } = req.query;
    const tenantId = req.user!.tenantId;

    const where: any = { tenantId };
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { code: { contains: search as string, mode: 'insensitive' } },
        { taxId: { contains: search as string } },
      ];
    }

    const companies = await prisma.company.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: companies });
  } catch (error) {
    next(error);
  }
});

// Get company by ID
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const company = await prisma.company.findFirst({
      where: { id, tenantId },
      include: {
        accounts: {
          include: { account: true }
        }
      }
    });

    if (!company) {
      throw new AppError('شرکت یافت نشد', 404);
    }

    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
});

// Create company
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = companySchema.parse(req.body);
    const tenantId = req.user!.tenantId;

    const company = await prisma.company.create({
      data: {
        ...data,
        tenantId,
      }
    });

    res.status(201).json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
});

// Update company
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = companySchema.parse(req.body);
    const tenantId = req.user!.tenantId;

    const company = await prisma.company.findFirst({
      where: { id, tenantId }
    });

    if (!company) {
      throw new AppError('شرکت یافت نشد', 404);
    }

    const updated = await prisma.company.update({
      where: { id },
      data,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// Delete company
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const company = await prisma.company.findFirst({
      where: { id, tenantId }
    });

    if (!company) {
      throw new AppError('شرکت یافت نشد', 404);
    }

    await prisma.company.delete({ where: { id } });

    res.json({ success: true, message: 'شرکت با موفقیت حذف شد' });
  } catch (error) {
    next(error);
  }
});

export default router;
