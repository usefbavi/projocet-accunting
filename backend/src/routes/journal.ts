import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

const entryLineSchema = z.object({
  accountId: z.string().uuid(),
  subAccountId: z.string().uuid().optional().nullable(),
  debit: z.number().nonnegative(),
  credit: z.number().nonnegative(),
  description: z.string().optional(),
});

const entrySchema = z.object({
  entryNumber: z.string().min(1, 'شماره سند الزامی است'),
  referenceNumber: z.string().optional(),
  entryDate: z.string().datetime(),
  description: z.string().optional(),
  lines: z.array(entryLineSchema).min(2, 'حداقل دو ردیف الزامی است'),
});

// Get all entries
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { startDate, endDate, status, page = '1', limit = '20' } = req.query;
    const tenantId = req.user!.tenantId;

    const where: any = { tenantId };
    if (startDate || endDate) {
      where.entryDate = {};
      if (startDate) where.entryDate.gte = new Date(startDate as string);
      if (endDate) where.entryDate.lte = new Date(endDate as string);
    }
    if (status) where.status = status;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [entries, total] = await Promise.all([
      prisma.journalEntry.findMany({
        where,
        skip,
        take: parseInt(limit as string),
        orderBy: { entryDate: 'desc' },
        include: {
          lines: {
            include: {
              account: true,
              subAccount: true,
            }
          },
          createdBy: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        }
      }),
      prisma.journalEntry.count({ where })
    ]);

    res.json({
      success: true,
      data: entries,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get entry by ID
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const entry = await prisma.journalEntry.findFirst({
      where: { id, tenantId },
      include: {
        lines: {
          include: {
            account: true,
            subAccount: true,
          },
          orderBy: { lineNumber: 'asc' }
        },
        attachments: true,
        logs: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        createdBy: {
          select: { id: true, firstName: true, lastName: true, email: true }
        }
      }
    });

    if (!entry) {
      throw new AppError('سند یافت نشد', 404);
    }

    res.json({ success: true, data: entry });
  } catch (error) {
    next(error);
  }
});

// Create entry
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = entrySchema.parse(req.body);
    const tenantId = req.user!.tenantId;
    const userId = req.user!.id;

    // Check entry number uniqueness
    const existing = await prisma.journalEntry.findFirst({
      where: { tenantId, entryNumber: data.entryNumber }
    });

    if (existing) {
      throw new AppError('شماره سند تکراری است', 400);
    }

    // Calculate totals
    const totalDebit = data.lines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = data.lines.reduce((sum, line) => sum + line.credit, 0);

    // Validate balance
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new AppError('سند تراز نیست. مجموع بدهکار و بستانکار باید برابر باشد', 400);
    }

    // Validate accounts
    for (const line of data.lines) {
      const account = await prisma.chartOfAccount.findFirst({
        where: { id: line.accountId, tenantId }
      });

      if (!account) {
        throw new AppError(`حساب با کد ${line.accountId} یافت نشد`, 404);
      }

      if (account.isHeader) {
        throw new AppError(`امکان ثبت روی سرفصل ${account.name} وجود ندارد`, 400);
      }

      if (!account.isActive) {
        throw new AppError(`حساب ${account.name} غیرفعال است`, 400);
      }

      if (line.subAccountId) {
        const subAccount = await prisma.subAccount.findFirst({
          where: { id: line.subAccountId, tenantId, accountId: line.accountId }
        });

        if (!subAccount) {
          throw new AppError('تفضیل حساب نامعتبر است', 400);
        }
      }
    }

    // Create entry with lines
    const entry = await prisma.journalEntry.create({
      data: {
        tenantId,
        entryNumber: data.entryNumber,
        referenceNumber: data.referenceNumber,
        entryDate: new Date(data.entryDate),
        description: data.description,
        totalDebit,
        totalCredit,
        createdById: userId,
        status: 'DRAFT',
        lines: {
          create: data.lines.map((line, index) => ({
            tenantId,
            lineNumber: index + 1,
            accountId: line.accountId,
            subAccountId: line.subAccountId || null,
            debit: line.debit,
            credit: line.credit,
            description: line.description,
          }))
        },
        logs: {
          create: {
            userId,
            action: 'create',
            description: 'ایجاد سند',
          }
        }
      },
      include: {
        lines: {
          include: {
            account: true,
            subAccount: true,
          }
        }
      }
    });

    res.status(201).json({ success: true, data: entry });
  } catch (error) {
    next(error);
  }
});

// Update entry
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = entrySchema.partial().parse(req.body);
    const tenantId = req.user!.tenantId;
    const userId = req.user!.id;

    const entry = await prisma.journalEntry.findFirst({
      where: { id, tenantId }
    });

    if (!entry) {
      throw new AppError('سند یافت نشد', 404);
    }

    if (entry.status === 'POSTED') {
      throw new AppError('امکان ویرایش سند ثبت شده وجود ندارد', 400);
    }

    // If lines are being updated, recalculate
    let updateData: any = {};
    if (data.lines) {
      const totalDebit = data.lines.reduce((sum, line) => sum + line.debit, 0);
      const totalCredit = data.lines.reduce((sum, line) => sum + line.credit, 0);

      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        throw new AppError('سند تراز نیست', 400);
      }

      updateData.totalDebit = totalDebit;
      updateData.totalCredit = totalCredit;

      // Delete old lines and create new ones
      await prisma.journalEntryLine.deleteMany({
        where: { entryId: id }
      });

      updateData.lines = {
        create: data.lines.map((line, index) => ({
          tenantId,
          lineNumber: index + 1,
          accountId: line.accountId,
          subAccountId: line.subAccountId || null,
          debit: line.debit,
          credit: line.credit,
          description: line.description,
        }))
      };
    }

    // Update entry
    const updated = await prisma.journalEntry.update({
      where: { id },
      data: {
        ...updateData,
        entryNumber: data.entryNumber,
        referenceNumber: data.referenceNumber,
        entryDate: data.entryDate ? new Date(data.entryDate) : undefined,
        description: data.description,
      },
      include: {
        lines: {
          include: {
            account: true,
            subAccount: true,
          }
        }
      }
    });

    // Log change
    await prisma.entryLog.create({
      data: {
        entryId: id,
        userId,
        action: 'update',
        description: 'ویرایش سند',
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// Approve entry
router.post('/:id/approve', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;
    const userId = req.user!.id;

    const entry = await prisma.journalEntry.findFirst({
      where: { id, tenantId }
    });

    if (!entry) {
      throw new AppError('سند یافت نشد', 404);
    }

    const updated = await prisma.journalEntry.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedById: userId,
        approvedAt: new Date(),
      }
    });

    await prisma.entryLog.create({
      data: {
        entryId: id,
        userId,
        action: 'approve',
        description: 'تایید سند',
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// Post entry
router.post('/:id/post', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;
    const userId = req.user!.id;

    const entry = await prisma.journalEntry.findFirst({
      where: { id, tenantId }
    });

    if (!entry) {
      throw new AppError('سند یافت نشد', 404);
    }

    if (entry.status !== 'APPROVED') {
      throw new AppError('فقط اسناد تایید شده قابل ثبت هستند', 400);
    }

    const updated = await prisma.journalEntry.update({
      where: { id },
      data: {
        status: 'POSTED',
      }
    });

    await prisma.entryLog.create({
      data: {
        entryId: id,
        userId,
        action: 'post',
        description: 'ثبت سند',
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

export default router;
