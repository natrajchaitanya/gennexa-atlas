import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { errorResponse } from '../lib/response';
import { writeToVault } from '../services/vault-writer';

const ALLOWED_REGIONS = ['asia-south1', 'us-east1', 'eu-west1', 'ap-southeast1'];

/**
 * Set tenant RLS context for all subsequent DB queries in this request.
 * Must run AFTER requireAuth.
 */
export async function setTenantContext(req: Request, res: Response, next: NextFunction) {
  if (!req.tenantId) {
    return res.status(400).json(errorResponse('MISSING_TENANT', 'Tenant context not established'));
  }

  try {
    // Set PostgreSQL session variable for RLS
    await supabaseAdmin.rpc('set_config', {
      setting: 'app.current_tenant_id',
      value: req.tenantId,
    });

    next();
  } catch (err) {
    return res.status(500).json(errorResponse('TENANT_CONTEXT_ERROR', 'Failed to set tenant context'));
  }
}

/**
 * Enforce data residency: reject requests that would store data outside the tenant's region.
 */
export async function enforceDataResidency(req: Request, res: Response, next: NextFunction) {
  if (!req.tenantId) {
    return next();
  }

  try {
    const { data: tenant } = await supabaseAdmin
      .from('tenants')
      .select('data_residency_region')
      .eq('id', req.tenantId)
      .single();

    if (!tenant) {
      return next();
    }

    // Attach residency region to request for downstream use
    (req as any).dataResidencyRegion = tenant.data_residency_region;

    // If request specifies a target region, validate it matches
    const targetRegion = req.body?.region || req.query?.region;
    if (targetRegion && targetRegion !== tenant.data_residency_region) {
      await writeToVault({
        tenantId: req.tenantId,
        eventType: 'compliance',
        entityType: 'tenant',
        entityId: req.tenantId,
        action: 'data_residency_violation_blocked',
        actorId: req.userId,
        payload: { requested_region: targetRegion, allowed_region: tenant.data_residency_region },
      });

      return res.status(403).json(errorResponse(
        'DATA_RESIDENCY_VIOLATION',
        `Data must remain in region: ${tenant.data_residency_region}`
      ));
    }

    next();
  } catch (err) {
    next();
  }
}

export { ALLOWED_REGIONS };
