import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { tenantMiddleware } from './middleware/tenant';
import authRoutes from './routes/auth';
import personRoutes from './routes/persons';
import companyRoutes from './routes/companies';
import accountRoutes from './routes/accounts';
import journalRoutes from './routes/journal';
import reportRoutes from './routes/reports';
import payrollRoutes from './routes/payroll';
import periodRoutes from './routes/periods';
import dashboardRoutes from './routes/dashboard';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/persons', tenantMiddleware, personRoutes);
app.use('/api/companies', tenantMiddleware, companyRoutes);
app.use('/api/accounts', tenantMiddleware, accountRoutes);
app.use('/api/journal', tenantMiddleware, journalRoutes);
app.use('/api/reports', tenantMiddleware, reportRoutes);
app.use('/api/payroll', tenantMiddleware, payrollRoutes);
app.use('/api/periods', tenantMiddleware, periodRoutes);
app.use('/api/dashboard', tenantMiddleware, dashboardRoutes);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});
