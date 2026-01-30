import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

const accountSchema = z.object({
  code: z.string().min(1, 'کد حساب الزامی است'),
  name: z.string().min(1, 'نام حساب الزامی است'),
  parentId: z.string().uuid().optional().nullable(),
  level: z.number().int().min(1).max(4),
  accountType: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
  isHeader: z.boolean().default(false),
  description: z.string().optional(),
});

// Get tree structure
router.get('/tree', async (req: AuthRequest, res, next) => {
  try {
    const tenantId = req.user!.tenantId;

    const accounts = await prisma.chartOfAccount.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ level: 'asc' }, { code: 'asc' }],
    });

    // Build tree structure
    const buildTree = (parentId: string | null = null) => {
      return accounts
        .filter(acc => acc.parentId === parentId)
        .map(acc => ({
          ...acc,
          children: buildTree(acc.id),
        }));
    };

    const tree = buildTree();

    res.json({ success: true, data: tree });
  } catch (error) {
    next(error);
  }
});

// Get all accounts (flat)
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { level, accountType, isActive } = req.query;
    const tenantId = req.user!.tenantId;

    const where: any = { tenantId };
    if (level) where.level = parseInt(level as string);
    if (accountType) where.accountType = accountType;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const accounts = await prisma.chartOfAccount.findMany({
      where,
      orderBy: [{ level: 'asc' }, { code: 'asc' }],
      include: {
        parent: true,
        children: true,
      }
    });

    res.json({ success: true, data: accounts });
  } catch (error) {
    next(error);
  }
});

// Get account by ID
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const account = await prisma.chartOfAccount.findFirst({
      where: { id, tenantId },
      include: {
        parent: true,
        children: true,
        subAccounts: true,
      }
    });

    if (!account) {
      throw new AppError('حساب یافت نشد', 404);
    }

    res.json({ success: true, data: account });
  } catch (error) {
    next(error);
  }
});

// Create account
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = accountSchema.parse(req.body);
    const tenantId = req.user!.tenantId;

    // Check code uniqueness
    const existing = await prisma.chartOfAccount.findFirst({
      where: { tenantId, code: data.code }
    });

    if (existing) {
      throw new AppError('کد حساب تکراری است', 400);
    }

    // Validate parent if provided
    if (data.parentId) {
      const parent = await prisma.chartOfAccount.findFirst({
        where: { id: data.parentId, tenantId }
      });

      if (!parent) {
        throw new AppError('حساب والد یافت نشد', 404);
      }

      if (data.level !== parent.level + 1) {
        throw new AppError('سطح حساب نامعتبر است', 400);
      }
    }

    const account = await prisma.chartOfAccount.create({
      data: {
        ...data,
        tenantId,
        parentId: data.parentId || null,
      }
    });

    res.status(201).json({ success: true, data: account });
  } catch (error) {
    next(error);
  }
});

// Update account
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = accountSchema.partial().parse(req.body);
    const tenantId = req.user!.tenantId;

    const account = await prisma.chartOfAccount.findFirst({
      where: { id, tenantId }
    });

    if (!account) {
      throw new AppError('حساب یافت نشد', 404);
    }

    const updated = await prisma.chartOfAccount.update({
      where: { id },
      data,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// Delete account
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const account = await prisma.chartOfAccount.findFirst({
      where: { id, tenantId },
      include: { children: true }
    });

    if (!account) {
      throw new AppError('حساب یافت نشد', 404);
    }

    if (account.children.length > 0) {
      throw new AppError('امکان حذف حساب دارای زیرمجموعه وجود ندارد', 400);
    }

    await prisma.chartOfAccount.delete({ where: { id } });

    res.json({ success: true, message: 'حساب با موفقیت حذف شد' });
  } catch (error) {
    next(error);
  }
});

export default router;
