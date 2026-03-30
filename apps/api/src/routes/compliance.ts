import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { successResponse, errorResponse } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import { setTenantContext } from '../middleware/tenant-context';
import { writeToVault } from '../services/vault-writer';

const router = Router();

// All compliance routes require auth + tenant context
router.use(requireAuth, setTenantContext);

// ============================================================================
// DATA SUBJECT ACCESS REQUESTS (DPDP / GDPR)
// ============================================================================

/**
 * POST /compliance/data-access-request
 * Submit a data access/erasure/portability request.
 */
router.post('/data-access-request', async (req: Request, res: Response) => {
  const { request_type, subject_user_id, reason } = req.body;

  if (!request_type || !subject_user_id) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'request_type and subject_user_id are required'));
  }

  const validTypes = ['access', 'rectification', 'erasure', 'portability', 'restriction'];
  if (!validTypes.includes(request_type)) {
    return res.status(400).json(errorResponse('INVALID_TYPE', `Must be one of: ${validTypes.join(', ')}`));
  }

  try {
    // 30-day deadline per DPDP/GDPR
    const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: request, error } = await supabaseAdmin
      .from('data_access_requests')
      .insert({
        tenant_id: req.tenantId,
        request_type,
        subject_user_id,
        requested_by: req.userId,
        reason: reason || null,
        deadline_at: deadline,
        created_by: req.userId,
        updated_by: req.userId,
      })
      .select()
      .single();

    if (error || !request) {
      return res.status(500).json(errorResponse('REQUEST_FAILED', 'Failed to create data access request'));
    }

    // Log to vault
    await writeToVault({
      tenantId: req.tenantId!,
      eventType: 'compliance',
      entityType: 'data_access_request',
      entityId: request.id,
      action: 'data_access_request_created',
      actorId: req.userId,
      payload: { request_type, subject_user_id, deadline },
    });

    return res.status(201).json(successResponse(request));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Data access request failed'));
  }
});

/**
 * GET /compliance/data-access-requests
 * List all data access requests for this tenant (filterable by status).
 */
router.get('/data-access-requests', requireRole('ceo', 'compliance_officer', 'legal_head'), async (req: Request, res: Response) => {
  const status = req.query.status as string;
  const page = parseInt(req.query.page as string) || 1;
  const perPage = Math.min(parseInt(req.query.per_page as string) || 20, 100);
  const offset = (page - 1) * perPage;

  try {
    let query = supabaseAdmin
      .from('data_access_requests')
      .select('*', { count: 'exact' })
      .eq('tenant_id', req.tenantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + perPage - 1);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: requests, error, count } = await query;

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch requests'));
    }

    return res.status(200).json(successResponse(requests, {
      page,
      per_page: perPage,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / perPage),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Request fetch failed'));
  }
});

/**
 * PATCH /compliance/data-access-requests/:id
 * Update request status (processing → completed).
 */
router.patch('/data-access-requests/:id', requireRole('ceo', 'compliance_officer'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, response_data } = req.body;

  try {
    const updates: Record<string, any> = {
      status,
      updated_at: new Date().toISOString(),
      updated_by: req.userId,
    };

    if (status === 'completed') {
      updates.completed_at = new Date().toISOString();
      if (response_data) updates.response_data = response_data;
    }

    const { data: request, error } = await supabaseAdmin
      .from('data_access_requests')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', req.tenantId)
      .select()
      .single();

    if (error || !request) {
      return res.status(404).json(errorResponse('NOT_FOUND', 'Request not found'));
    }

    await writeToVault({
      tenantId: req.tenantId!,
      eventType: 'compliance',
      entityType: 'data_access_request',
      entityId: id,
      action: `data_access_request_${status}`,
      actorId: req.userId,
      payload: { status },
    });

    return res.status(200).json(successResponse(request));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Request update failed'));
  }
});

// ============================================================================
// BREACH NOTIFICATIONS
// ============================================================================

/**
 * POST /compliance/breaches
 * Report a new data breach (starts 72-hour countdown).
 */
router.post('/breaches', requireRole('ceo', 'compliance_officer', 'it_head'), async (req: Request, res: Response) => {
  const { title, description, severity, affected_users_count, affected_data_types } = req.body;

  if (!title || !description) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'title and description are required'));
  }

  try {
    const detectedAt = new Date();
    const notificationDeadline = new Date(detectedAt.getTime() + 72 * 60 * 60 * 1000); // 72 hours

    const { data: breach, error } = await supabaseAdmin
      .from('breach_notifications')
      .insert({
        tenant_id: req.tenantId,
        title,
        description,
        severity: severity || 'medium',
        detected_at: detectedAt.toISOString(),
        notification_deadline: notificationDeadline.toISOString(),
        affected_users_count: affected_users_count || 0,
        affected_data_types: affected_data_types || [],
        created_by: req.userId,
        updated_by: req.userId,
      })
      .select()
      .single();

    if (error || !breach) {
      return res.status(500).json(errorResponse('BREACH_REPORT_FAILED', 'Failed to report breach'));
    }

    // Log to vault (critical event)
    await writeToVault({
      tenantId: req.tenantId!,
      eventType: 'security',
      entityType: 'breach_notification',
      entityId: breach.id,
      action: 'breach_detected',
      actorId: req.userId,
      payload: { title, severity, notification_deadline: notificationDeadline.toISOString(), affected_users_count },
    });

    return res.status(201).json(successResponse({
      ...breach,
      hours_remaining: 72,
      deadline_utc: notificationDeadline.toISOString(),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Breach reporting failed'));
  }
});

/**
 * GET /compliance/breaches
 * List breach notifications with countdown timers.
 */
router.get('/breaches', requireRole('ceo', 'compliance_officer', 'legal_head'), async (req: Request, res: Response) => {
  const status = req.query.status as string;

  try {
    let query = supabaseAdmin
      .from('breach_notifications')
      .select('*')
      .eq('tenant_id', req.tenantId)
      .is('deleted_at', null)
      .order('detected_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data: breaches, error } = await query;

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch breaches'));
    }

    // Add countdown info to each breach
    const now = Date.now();
    const enriched = (breaches || []).map(b => {
      const deadline = new Date(b.notification_deadline).getTime();
      const msRemaining = Math.max(0, deadline - now);
      return {
        ...b,
        hours_remaining: Math.round(msRemaining / (60 * 60 * 1000) * 10) / 10,
        is_overdue: msRemaining === 0 && b.status !== 'notified' && b.status !== 'resolved',
      };
    });

    return res.status(200).json(successResponse(enriched));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Breach fetch failed'));
  }
});

/**
 * PATCH /compliance/breaches/:id
 * Update breach status (investigating → contained → notified → resolved).
 */
router.patch('/breaches/:id', requireRole('ceo', 'compliance_officer'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, remediation_steps } = req.body;

  try {
    const updates: Record<string, any> = {
      status,
      updated_at: new Date().toISOString(),
      updated_by: req.userId,
    };

    if (status === 'notified') updates.notified_at = new Date().toISOString();
    if (status === 'resolved') updates.resolved_at = new Date().toISOString();
    if (remediation_steps) updates.remediation_steps = remediation_steps;

    const { data: breach, error } = await supabaseAdmin
      .from('breach_notifications')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', req.tenantId)
      .select()
      .single();

    if (error || !breach) {
      return res.status(404).json(errorResponse('NOT_FOUND', 'Breach not found'));
    }

    await writeToVault({
      tenantId: req.tenantId!,
      eventType: 'security',
      entityType: 'breach_notification',
      entityId: id,
      action: `breach_${status}`,
      actorId: req.userId,
      payload: { status, remediation_steps },
    });

    return res.status(200).json(successResponse(breach));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Breach update failed'));
  }
});

// ============================================================================
// AUDIT TRAIL (queryable vault events)
// ============================================================================

/**
 * GET /compliance/audit-trail
 * Search and filter vault events. Read-only.
 */
router.get('/audit-trail', requireRole('ceo', 'compliance_officer', 'legal_head', 'break_glass'), async (req: Request, res: Response) => {
  const { event_type, entity_type, actor_id, from, to, search } = req.query;
  const page = parseInt(req.query.page as string) || 1;
  const perPage = Math.min(parseInt(req.query.per_page as string) || 50, 200);
  const offset = (page - 1) * perPage;

  try {
    let query = supabaseAdmin
      .from('vault_events')
      .select('*', { count: 'exact' })
      .eq('tenant_id', req.tenantId)
      .order('created_at', { ascending: false })
      .range(offset, offset + perPage - 1);

    if (event_type) query = query.eq('event_type', event_type as string);
    if (entity_type) query = query.eq('entity_type', entity_type as string);
    if (actor_id) query = query.eq('actor_id', actor_id as string);
    if (from) query = query.gte('created_at', from as string);
    if (to) query = query.lte('created_at', to as string);
    if (search) query = query.ilike('action', `%${search}%`);

    const { data: events, error, count } = await query;

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to query audit trail'));
    }

    return res.status(200).json(successResponse(events, {
      page,
      per_page: perPage,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / perPage),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Audit trail query failed'));
  }
});

// ============================================================================
// CHANGELOG (side-by-side diffs)
// ============================================================================

/**
 * GET /compliance/changelog
 * Get change history for an entity (side-by-side diffs).
 */
router.get('/changelog', async (req: Request, res: Response) => {
  const { entity_type, entity_id } = req.query;
  const page = parseInt(req.query.page as string) || 1;
  const perPage = Math.min(parseInt(req.query.per_page as string) || 50, 200);
  const offset = (page - 1) * perPage;

  if (!entity_type || !entity_id) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'entity_type and entity_id are required'));
  }

  try {
    const { data: entries, error, count } = await supabaseAdmin
      .from('changelog_entries')
      .select('*', { count: 'exact' })
      .eq('tenant_id', req.tenantId)
      .eq('entity_type', entity_type as string)
      .eq('entity_id', entity_id as string)
      .order('changed_at', { ascending: false })
      .range(offset, offset + perPage - 1);

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch changelog'));
    }

    // Group by timestamp for side-by-side display
    const grouped: Record<string, any[]> = {};
    for (const entry of entries || []) {
      const key = entry.changed_at;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push({
        field: entry.field_name,
        old: entry.old_value,
        new: entry.new_value,
        changed_by: entry.changed_by,
      });
    }

    return res.status(200).json(successResponse({
      entity_type,
      entity_id,
      changes: Object.entries(grouped).map(([timestamp, fields]) => ({
        timestamp,
        fields,
      })),
    }, {
      page,
      per_page: perPage,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / perPage),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Changelog fetch failed'));
  }
});

export default router;
