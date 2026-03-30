import { createClient } from '@supabase/supabase-js';

const vaultClient = createClient(
  process.env.VAULT_SUPABASE_URL || '',
  process.env.VAULT_SUPABASE_SERVICE_ROLE_KEY || ''
);

export interface VaultEvent {
  tenantId: string;
  eventType: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId?: string;
  payload?: any;
  payloadHash?: string;
}

export async function writeToVault(event: VaultEvent): Promise<boolean> {
  try {
    const { error } = await vaultClient
      .from('vault_events')
      .insert([{
        tenant_id: event.tenantId,
        event_type: event.eventType,
        entity_type: event.entityType,
        entity_id: event.entityId,
        action: event.action,
        actor_id: event.actorId,
        payload: event.payload,
        payload_hash: event.payloadHash
      }]);

    if (error) {
      console.error('Vault write failed:', error);
      return false;
    }

    console.log(`✅ Vault event recorded: ${event.action}`);
    return true;
  } catch (err) {
    console.error('Vault error:', err);
    return false;
  }
}
