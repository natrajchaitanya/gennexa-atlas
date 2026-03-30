import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Main database client (with service role for admin operations)
export const supabaseAdmin: SupabaseClient = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// Create a client scoped to a specific tenant (sets RLS context)
export async function supabaseForTenant(tenantId: string): Promise<SupabaseClient> {
  const client = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    {
      global: {
        headers: {
          'x-tenant-id': tenantId,
        },
      },
    }
  );

  // Set RLS context
  await client.rpc('set_config', {
    setting: 'app.current_tenant_id',
    value: tenantId,
  });

  return client;
}
