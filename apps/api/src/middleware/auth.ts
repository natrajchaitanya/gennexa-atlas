import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { errorResponse } from '../lib/response';

// Extend Express Request to carry auth context
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      tenantId?: string;
      userRole?: string;
      userEmail?: string;
    }
  }
}

/**
 * Verify JWT from Supabase and attach user context to request.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Missing or invalid authorization header'));
  }

  const token = authHeader.slice(7);

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json(errorResponse('UNAUTHORIZED', 'Invalid or expired token'));
    }

    // Look up user in our users table to get tenant + role
    const { data: appUser, error: userError } = await supabaseAdmin
      .from('users')
      .select('id, tenant_id, role, email')
      .eq('id', user.id)
      .is('deleted_at', null)
      .single();

    if (userError || !appUser) {
      return res.status(403).json(errorResponse('FORBIDDEN', 'User not found in system'));
    }

    req.userId = appUser.id;
    req.tenantId = appUser.tenant_id;
    req.userRole = appUser.role;
    req.userEmail = appUser.email;

    next();
  } catch (err) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Authentication failed'));
  }
}

/**
 * Require specific RBAC roles.
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json(errorResponse('FORBIDDEN', `Requires one of: ${roles.join(', ')}`));
    }
    next();
  };
}

/**
 * Admin-only middleware: uses service role key header instead of JWT.
 * For internal/provisioning endpoints.
 */
export function requireAdminKey(req: Request, res: Response, next: NextFunction) {
  const adminKey = req.headers['x-admin-key'];
  const expectedKey = process.env.ADMIN_API_KEY;

  if (!expectedKey || adminKey !== expectedKey) {
    return res.status(401).json(errorResponse('UNAUTHORIZED', 'Invalid admin key'));
  }
  next();
}
