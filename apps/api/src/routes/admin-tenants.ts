import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { successResponse, errorResponse } from '../lib/response';
import { requireAdminKey } from '../middleware/auth';
import { writeToVault } from '../services/vault-writer';
import { ALLOWED_REGIONS } from '../middleware/tenant-context';

const router = Router();

// All admin tenant routes require admin API key
router.use(requireAdminKey);

/**
 * POST /admin/tenants/provision
 * Create a new tenant with settings, data residency, and usage limits.
 */
router.post('/provision', async (req: Request, res: Response) => {
  const { name, region, plan, max_users, max_storage_gb, admin_email } = req.body;

  if (!name || !region) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'name and region are required'));
  }

  if (!ALLOWED_REGIONS.includes(region)) {
    return res.status(400).json(errorResponse('INVALID_REGION', `Region must be one of: ${ALLOWED_REGIONS.join(', ')}`));
  }

  try {
    // Create tenant
    const { data: tenant, error: tenantError } = await supabaseAdmin
      .from('tenants')
      .insert({
        name,
        region,
        plan: plan || 'trial',
        data_residency_region: region,
        max_users: max_users || 50,
        max_storage_gb: max_storage_gb || 10,
        trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14-day trial
      })
      .select()
      .single();

    if (tenantError || !tenant) {
      return res.status(500).json(errorResponse('PROVISION_FAILED', 'Failed to create tenant'));
    }

    // Create default tenant settings
    const defaultSettings = [
      { tenant_id: tenant.id, setting_key: 'data_residency', setting_value: { region, enforcement: 'strict' }, created_by: tenant.id, updated_by: tenant.id },
      { tenant_id: tenant.id, setting_key: 'billing', setting_value: { plan: plan || 'trial', currency: 'INR' }, created_by: tenant.id, updated_by: tenant.id },
      { tenant_id: tenant.id, setting_key: 'notifications', setting_value: { email: true, whatsapp: false, slack: false }, created_by: tenant.id, updated_by: tenant.id },
    ];

    await supabaseAdmin.from('tenant_settings').insert(defaultSettings);

    // Log to vault
    await writeToVault({
      tenantId: tenant.id,
      eventType: 'admin',
      entityType: 'tenant',
      entityId: tenant.id,
      action: 'tenant_provisioned',
      payload: { name, region, plan: plan || 'trial', admin_email },
    });

    // Generate a simple API key (in production, use a proper key management system)
    const apiKey = `gxa_${Buffer.from(tenant.id).toString('base64url').slice(0, 32)}`;

    return res.status(201).json(successResponse({
      tenant_id: tenant.id,
      name: tenant.name,
      region: tenant.region,
      plan: tenant.plan,
      api_key: apiKey,
      trial_ends_at: tenant.trial_ends_at,
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Tenant provisioning failed'));
  }
});

/**
 * GET /admin/tenants/:id
 * Get tenant details including settings and usage summary.
 */
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const { data: tenant, error } = await supabaseAdmin
      .from('tenants')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .single();

    if (error || !tenant) {
      return res.status(404).json(errorResponse('NOT_FOUND', 'Tenant not found'));
    }

    // Get settings
    const { data: settings } = await supabaseAdmin
      .from('tenant_settings')
      .select('setting_key, setting_value')
      .eq('tenant_id', id)
      .is('deleted_at', null);

    // Get user count
    const { count: userCount } = await supabaseAdmin
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', id)
      .is('deleted_at', null);

    return res.status(200).json(successResponse({
      ...tenant,
      settings: settings?.reduce((acc, s) => ({ ...acc, [s.setting_key]: s.setting_value }), {}),
      current_users: userCount || 0,
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch tenant'));
  }
});

/**
 * PATCH /admin/tenants/:id
 * Update tenant settings (plan, limits, etc). Soft-delete only.
 */
router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { plan, max_users, max_storage_gb, data_residency_region } = req.body;

  try {
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (plan) updates.plan = plan;
    if (max_users) updates.max_users = max_users;
    if (max_storage_gb) updates.max_storage_gb = max_storage_gb;
    if (data_residency_region) {
      if (!ALLOWED_REGIONS.includes(data_residency_region)) {
        return res.status(400).json(errorResponse('INVALID_REGION', `Region must be one of: ${ALLOWED_REGIONS.join(', ')}`));
      }
      updates.data_residency_region = data_residency_region;
    }

    const { data: tenant, error } = await supabaseAdmin
      .from('tenants')
      .update(updates)
      .eq('id', id)
      .is('deleted_at', null)
      .select()
      .single();

    if (error || !tenant) {
      return res.status(404).json(errorResponse('NOT_FOUND', 'Tenant not found'));
    }

    await writeToVault({
      tenantId: id,
      eventType: 'admin',
      entityType: 'tenant',
      entityId: id,
      action: 'tenant_updated',
      payload: updates,
    });

    return res.status(200).json(successResponse(tenant));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to update tenant'));
  }
});

/**
 * GET /admin/tenants
 * List all tenants (paginated).
 */
router.get('/', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const perPage = Math.min(parseInt(req.query.per_page as string) || 20, 100);
  const offset = (page - 1) * perPage;

  try {
    const { data: tenants, error, count } = await supabaseAdmin
      .from('tenants')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + perPage - 1);

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to list tenants'));
    }

    return res.status(200).json(successResponse(tenants, {
      page,
      per_page: perPage,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / perPage),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to list tenants'));
  }
});

export default router;
