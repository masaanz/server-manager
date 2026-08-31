import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware.js';

export type UserRole = 'superadmin' | 'devops' | 'developer' | 'client';

/**
 * Middleware to enforce role-based access control (RBAC)
 */
export const requireRole = (allowedRoles: UserRole | UserRole[]) => {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const userRole = (req.user.role || 'client').toLowerCase() as UserRole;

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        error: `Akses ditolak (Forbidden). Fitur ini memerlukan hak akses [${roles.join(', ')}], sedangkan akun Anda memiliki role [${userRole}].`
      });
    }

    next();
  };
};

export const requireSuperAdmin = requireRole('superadmin');
export const requireDevOps = requireRole(['superadmin', 'devops']);
export const requireDeveloper = requireRole(['superadmin', 'devops', 'developer']);
