-- Test data
INSERT INTO tenants (id, name, region) VALUES ('10000000-0000-0000-0000-000000000001'::uuid, 'Test Corp', 'us-east-1');
INSERT INTO users (id, tenant_id, email, role, created_by, updated_by) VALUES 
  ('20000000-0000-0000-0000-000000000001'::uuid, '10000000-0000-0000-0000-000000000001'::uuid, 'ceo@test.com', 'ceo', '20000000-0000-0000-0000-000000000001'::uuid, '20000000-0000-0000-0000-000000000001'::uuid);
INSERT INTO vault_events (tenant_id, event_type, entity_type, entity_id, action, payload_hash) VALUES ('10000000-0000-0000-0000-000000000001'::uuid, 'system', 'init', 'seed', 'data_seeded', 'hash');
