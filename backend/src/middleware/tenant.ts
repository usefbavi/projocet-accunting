import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    tenantId: string;
    email: string;
  };
}

export const tenantMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  // Extract tenant from JWT token (set by auth middleware)
  if (!req.user?.tenantId) {
    throw new AppError('Tenant context not found', 401);
  }

  // Add tenantId to request for easy access
  req.body.tenantId = req.user.tenantId;
  next();
};
