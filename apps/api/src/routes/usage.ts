import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { successResponse, errorResponse } from '../lib/response';
import { requireAdminKey } from '../middleware/auth';

const router = Router();

/**
 * POST /usage/track
 * Record a usage event (called internally by middleware/services).
 */
router.post('/track', async (req: Request, res: Response) => {
  const { tenant_id, event_type, quantity, metadata } = req.body;

  if (!tenant_id || !event_type) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'tenant_id and event_type are required'));
  }

  const validTypes = ['api_call', 'storage_bytes', 'active_user', 'agent_call'];
  if (!validTypes.includes(event_type)) {
    return res.status(400).json(errorResponse('INVALID_EVENT_TYPE', `Must be one of: ${validTypes.join(', ')}`));
  }

  try {
    const { error } = await supabaseAdmin
      .from('usage_events')
      .insert({
        tenant_id,
        event_type,
        quantity: quantity || 1,
        metadata: metadata || null,
      });

    if (error) {
      return res.status(500).json(errorResponse('TRACKING_FAILED', 'Failed to record usage event'));
    }

    return res.status(201).json(successResponse({ recorded: true }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Usage tracking failed'));
  }
});

/**
 * GET /admin/tenants/:id/usage
 * Get usage summary for a tenant within a date range.
 */
router.get('/tenants/:id/usage', requireAdminKey, async (req: Request, res: Response) => {
  const { id } = req.params;
  const from = req.query.from as string || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const to = req.query.to as string || new Date().toISOString();

  try {
    // Get raw counts by event type
    const { data: events, error } = await supabaseAdmin
      .from('usage_events')
      .select('event_type, quantity')
      .eq('tenant_id', id)
      .gte('recorded_at', from)
      .lte('recorded_at', to);

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch usage'));
    }

    // Aggregate by type
    const summary: Record<string, number> = {};
    for (const event of events || []) {
      summary[event.event_type] = (summary[event.event_type] || 0) + Number(event.quantity);
    }

    // Get tenant limits for comparison
    const { data: tenant } = await supabaseAdmin
      .from('tenants')
      .select('max_users, max_storage_gb, plan')
      .eq('id', id)
      .single();

    return res.status(200).json(successResponse({
      tenant_id: id,
      period: { from, to },
      usage: {
        api_calls: summary['api_call'] || 0,
        storage_bytes: summary['storage_bytes'] || 0,
        active_users: summary['active_user'] || 0,
        agent_calls: summary['agent_call'] || 0,
      },
      limits: tenant ? {
        max_users: tenant.max_users,
        max_storage_gb: tenant.max_storage_gb,
        plan: tenant.plan,
      } : null,
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Usage fetch failed'));
  }
});

export default router;
