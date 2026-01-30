import express from 'express';
import { prisma } from '../utils/prisma';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

// Dashboard data
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const tenantId = req.user!.tenantId;

    // Get current period (or latest)
    const currentPeriod = await prisma.fiscalPeriod.findFirst({
      where: {
        tenantId,
        status: 'OPEN',
      },
      orderBy: { startDate: 'desc' }
    });

    if (!currentPeriod) {
      return res.json({
        success: true,
        data: {
          message: 'دوره مالی فعالی یافت نشد',
          bankBalance: 0,
          cashBalance: 0,
          revenue: 0,
          expense: 0,
          profit: 0,
        }
      });
    }

    // Calculate bank and cash balances
    const bankAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'ASSET',
        name: { contains: 'بانک', mode: 'insensitive' },
        isActive: true,
      }
    });

    const cashAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'ASSET',
        name: { contains: 'صندوق', mode: 'insensitive' },
        isActive: true,
      }
    });

    const calculateBalance = async (accountIds: string[]) => {
      if (accountIds.length === 0) return 0;

      const lines = await prisma.journalEntryLine.findMany({
        where: {
          tenantId,
          accountId: { in: accountIds },
          entry: {
            entryDate: {
              gte: currentPeriod.startDate,
              lte: currentPeriod.endDate,
            },
            status: 'POSTED',
          }
        }
      });

      return lines.reduce((sum, line) => sum + Number(line.debit) - Number(line.credit), 0);
    };

    const bankBalance = await calculateBalance(bankAccounts.map(a => a.id));
    const cashBalance = await calculateBalance(cashAccounts.map(a => a.id));

    // Calculate revenue and expense
    const revenueAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'REVENUE',
        isActive: true,
        isHeader: false,
      }
    });

    const expenseAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'EXPENSE',
        isActive: true,
        isHeader: false,
      }
    });

    const revenue = await calculateBalance(revenueAccounts.map(a => a.id));
    const expense = await calculateBalance(expenseAccounts.map(a => a.id));
    const profit = revenue - expense;

    res.json({
      success: true,
      data: {
        bankBalance,
        cashBalance,
        revenue,
        expense,
        profit,
        period: currentPeriod,
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
