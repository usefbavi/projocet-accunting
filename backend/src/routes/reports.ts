import express from 'express';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../middleware/tenant';

const router = express.Router();
router.use(authenticate);

// Journal Ledger (دفتر روزانه)
router.get('/journal', async (req: AuthRequest, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const tenantId = req.user!.tenantId;

    if (!startDate || !endDate) {
      throw new AppError('تاریخ شروع و پایان الزامی است', 400);
    }

    const entries = await prisma.journalEntry.findMany({
      where: {
        tenantId,
        entryDate: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string),
        },
        status: 'POSTED',
      },
      include: {
        lines: {
          include: {
            account: true,
            subAccount: true,
          },
          orderBy: { lineNumber: 'asc' }
        }
      },
      orderBy: [
        { entryDate: 'asc' },
        { entryNumber: 'asc' }
      ]
    });

    res.json({ success: true, data: entries });
  } catch (error) {
    next(error);
  }
});

// Account Ledger (مرور حساب)
router.get('/account/:accountId', async (req: AuthRequest, res, next) => {
  try {
    const { accountId } = req.params;
    const { startDate, endDate, subAccountId } = req.query;
    const tenantId = req.user!.tenantId;

    if (!startDate || !endDate) {
      throw new AppError('تاریخ شروع و پایان الزامی است', 400);
    }

    const account = await prisma.chartOfAccount.findFirst({
      where: { id: accountId, tenantId }
    });

    if (!account) {
      throw new AppError('حساب یافت نشد', 404);
    }

    const where: any = {
      tenantId,
      accountId,
      entry: {
        entryDate: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string),
        },
        status: 'POSTED',
      }
    };

    if (subAccountId) {
      where.subAccountId = subAccountId;
    }

    const lines = await prisma.journalEntryLine.findMany({
      where,
      include: {
        entry: true,
        account: true,
        subAccount: true,
      },
      orderBy: {
        entry: {
          entryDate: 'asc'
        }
      }
    });

    // Calculate running balance
    let balance = 0;
    const ledger = lines.map(line => {
      balance += Number(line.debit) - Number(line.credit);
      return {
        ...line,
        balance,
      };
    });

    res.json({
      success: true,
      data: {
        account,
        ledger,
        openingBalance: 0, // TODO: Calculate from previous period
        closingBalance: balance,
      }
    });
  } catch (error) {
    next(error);
  }
});

// Trial Balance (تراز آزمایشی)
router.get('/trial-balance', async (req: AuthRequest, res, next) => {
  try {
    const { startDate, endDate, columns = '4' } = req.query;
    const tenantId = req.user!.tenantId;

    if (!startDate || !endDate) {
      throw new AppError('تاریخ شروع و پایان الزامی است', 400);
    }

    const start = new Date(startDate as string);
    const end = new Date(endDate as string);

    // Get all accounts
    const accounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        isActive: true,
        isHeader: false,
      },
      orderBy: [{ level: 'asc' }, { code: 'asc' }]
    });

    // Calculate balances for each account
    const balances = await Promise.all(
      accounts.map(async (account) => {
        const lines = await prisma.journalEntryLine.findMany({
          where: {
            tenantId,
            accountId: account.id,
            entry: {
              entryDate: {
                gte: start,
                lte: end,
              },
              status: 'POSTED',
            }
          }
        });

        const debit = lines.reduce((sum, line) => sum + Number(line.debit), 0);
        const credit = lines.reduce((sum, line) => sum + Number(line.credit), 0);
        const balance = debit - credit;

        return {
          account,
          debit,
          credit,
          balance,
        };
      })
    );

    const numColumns = parseInt(columns as string);
    let result: any = { accounts: balances };

    if (numColumns === 6) {
      // Add opening balance column
      result = {
        ...result,
        accounts: balances.map(b => ({
          ...b,
          openingDebit: 0, // TODO: Calculate
          openingCredit: 0, // TODO: Calculate
        }))
      };
    } else if (numColumns === 8) {
      // Add opening and closing balance columns
      result = {
        ...result,
        accounts: balances.map(b => ({
          ...b,
          openingDebit: 0,
          openingCredit: 0,
          closingDebit: b.balance > 0 ? b.balance : 0,
          closingCredit: b.balance < 0 ? Math.abs(b.balance) : 0,
        }))
      };
    }

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Income Statement (صورت سود و زیان)
router.get('/income-statement', async (req: AuthRequest, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const tenantId = req.user!.tenantId;

    if (!startDate || !endDate) {
      throw new AppError('تاریخ شروع و پایان الزامی است', 400);
    }

    const start = new Date(startDate as string);
    const end = new Date(endDate as string);

    // Get revenue accounts
    const revenueAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'REVENUE',
        isActive: true,
        isHeader: false,
      }
    });

    // Get expense accounts
    const expenseAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'EXPENSE',
        isActive: true,
        isHeader: false,
      }
    });

    const calculateAccountBalance = async (accountId: string) => {
      const lines = await prisma.journalEntryLine.findMany({
        where: {
          tenantId,
          accountId,
          entry: {
            entryDate: { gte: start, lte: end },
            status: 'POSTED',
          }
        }
      });

      return lines.reduce((sum, line) => sum + Number(line.credit) - Number(line.debit), 0);
    };

    const revenues = await Promise.all(
      revenueAccounts.map(async (account) => ({
        account,
        amount: await calculateAccountBalance(account.id),
      }))
    );

    const expenses = await Promise.all(
      expenseAccounts.map(async (account) => ({
        account,
        amount: await calculateAccountBalance(account.id),
      }))
    );

    const totalRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netIncome = totalRevenue - totalExpense;

    res.json({
      success: true,
      data: {
        revenues,
        expenses,
        totalRevenue,
        totalExpense,
        netIncome,
      }
    });
  } catch (error) {
    next(error);
  }
});

// Balance Sheet (ترازنامه)
router.get('/balance-sheet', async (req: AuthRequest, res, next) => {
  try {
    const { asOfDate } = req.query;
    const tenantId = req.user!.tenantId;

    if (!asOfDate) {
      throw new AppError('تاریخ الزامی است', 400);
    }

    const date = new Date(asOfDate as string);

    const calculateAccountBalance = async (accountId: string) => {
      const lines = await prisma.journalEntryLine.findMany({
        where: {
          tenantId,
          accountId,
          entry: {
            entryDate: { lte: date },
            status: 'POSTED',
          }
        }
      });

      return lines.reduce((sum, line) => sum + Number(line.debit) - Number(line.credit), 0);
    };

    // Assets
    const assetAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'ASSET',
        isActive: true,
        isHeader: false,
      }
    });

    const assets = await Promise.all(
      assetAccounts.map(async (account) => ({
        account,
        balance: await calculateAccountBalance(account.id),
      }))
    );

    // Liabilities
    const liabilityAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'LIABILITY',
        isActive: true,
        isHeader: false,
      }
    });

    const liabilities = await Promise.all(
      liabilityAccounts.map(async (account) => ({
        account,
        balance: await calculateAccountBalance(account.id),
      }))
    );

    // Equity
    const equityAccounts = await prisma.chartOfAccount.findMany({
      where: {
        tenantId,
        accountType: 'EQUITY',
        isActive: true,
        isHeader: false,
      }
    });

    const equity = await Promise.all(
      equityAccounts.map(async (account) => ({
        account,
        balance: await calculateAccountBalance(account.id),
      }))
    );

    const totalAssets = assets.reduce((sum, a) => sum + a.balance, 0);
    const totalLiabilities = liabilities.reduce((sum, l) => sum + Math.abs(l.balance), 0);
    const totalEquity = equity.reduce((sum, e) => sum + Math.abs(e.balance), 0);

    res.json({
      success: true,
      data: {
        assets,
        liabilities,
        equity,
        totalAssets,
        totalLiabilities,
        totalEquity,
        balance: Math.abs(totalAssets - (totalLiabilities + totalEquity)),
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
