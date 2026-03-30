import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { successResponse, errorResponse } from '../lib/response';
import { writeToVault } from '../services/vault-writer';

const router = Router();

/**
 * POST /billing/webhook
 * Stripe webhook receiver. Validates event and records billing event.
 * In production, verify Stripe signature with stripe.webhooks.constructEvent().
 */
router.post('/webhook', async (req: Request, res: Response) => {
  const { type, data } = req.body;

  if (!type || !data) {
    return res.status(400).json(errorResponse('VALIDATION_ERROR', 'type and data are required'));
  }

  // Map Stripe event types to our billing event types
  const eventTypeMap: Record<string, string> = {
    'customer.subscription.created': 'subscription_created',
    'customer.subscription.updated': 'subscription_updated',
    'customer.subscription.deleted': 'subscription_cancelled',
    'invoice.paid': 'invoice_paid',
    'invoice.payment_failed': 'invoice_failed',
    'charge.succeeded': 'payment_received',
    'charge.refunded': 'refund_issued',
  };

  const billingEventType = eventTypeMap[type];
  if (!billingEventType) {
    // Acknowledge but ignore unhandled events
    return res.status(200).json(successResponse({ acknowledged: true, handled: false }));
  }

  try {
    // Extract tenant from Stripe metadata
    const stripeCustomerId = data.object?.customer;
    const tenantId = data.object?.metadata?.tenant_id;

    if (!tenantId) {
      // Try to look up tenant by Stripe customer ID
      const { data: tenant } = await supabaseAdmin
        .from('tenants')
        .select('id')
        .eq('stripe_customer_id', stripeCustomerId)
        .single();

      if (!tenant) {
        return res.status(200).json(successResponse({ acknowledged: true, handled: false, reason: 'tenant_not_found' }));
      }

      data.object.metadata = { ...data.object.metadata, tenant_id: tenant.id };
    }

    const resolvedTenantId = tenantId || data.object?.metadata?.tenant_id;

    // Record billing event
    const { error: insertError } = await supabaseAdmin
      .from('billing_events')
      .insert({
        tenant_id: resolvedTenantId,
        event_type: billingEventType,
        stripe_event_id: data.object?.id || null,
        stripe_customer_id: stripeCustomerId || null,
        stripe_subscription_id: data.object?.subscription || data.object?.id || null,
        amount_cents: data.object?.amount || data.object?.amount_paid || null,
        currency: data.object?.currency?.toUpperCase() || 'INR',
        metadata: data.object,
      });

    if (insertError) {
      console.error('Billing event insert failed:', insertError);
      return res.status(500).json(errorResponse('BILLING_EVENT_FAILED', 'Failed to record billing event'));
    }

    // Handle plan changes: update tenant record
    if (billingEventType === 'subscription_created' || billingEventType === 'subscription_updated') {
      const plan = data.object?.items?.data?.[0]?.price?.lookup_key || data.object?.metadata?.plan;
      if (plan) {
        await supabaseAdmin
          .from('tenants')
          .update({
            plan,
            stripe_customer_id: stripeCustomerId,
            updated_at: new Date().toISOString(),
          })
          .eq('id', resolvedTenantId);
      }
    }

    // Handle cancellation: set plan to 'cancelled'
    if (billingEventType === 'subscription_cancelled') {
      await supabaseAdmin
        .from('tenants')
        .update({ plan: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', resolvedTenantId);
    }

    // Log to vault
    await writeToVault({
      tenantId: resolvedTenantId,
      eventType: 'billing',
      entityType: 'billing_event',
      entityId: data.object?.id || 'unknown',
      action: `billing_${billingEventType}`,
      payload: { stripe_event_type: type, amount_cents: data.object?.amount },
    });

    return res.status(200).json(successResponse({ acknowledged: true, handled: true, event_type: billingEventType }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Webhook processing failed'));
  }
});

/**
 * GET /billing/events/:tenantId
 * Get billing history for a tenant. Admin-only.
 */
router.get('/events/:tenantId', async (req: Request, res: Response) => {
  const { tenantId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const perPage = Math.min(parseInt(req.query.per_page as string) || 20, 100);
  const offset = (page - 1) * perPage;

  try {
    const { data: events, error, count } = await supabaseAdmin
      .from('billing_events')
      .select('*', { count: 'exact' })
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .range(offset, offset + perPage - 1);

    if (error) {
      return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch billing events'));
    }

    return res.status(200).json(successResponse(events, {
      page,
      per_page: perPage,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / perPage),
    }));
  } catch (err) {
    return res.status(500).json(errorResponse('INTERNAL_ERROR', 'Billing events fetch failed'));
  }
});

export default router;
