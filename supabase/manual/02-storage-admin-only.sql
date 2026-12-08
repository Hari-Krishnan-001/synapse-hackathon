-- STEP 2: admin-only mutation policies for Image and synapse-winners.
-- Public SELECT policies are intentionally left unchanged.
BEGIN;
DROP POLICY IF EXISTS "Synapse staff can delete public images" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff can upload public images" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff delete winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff update winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff upload winners photos" ON storage.objects;
CREATE POLICY "Synapse staff can delete public images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'Image' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Synapse staff can upload public images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'Image' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Synapse staff delete winners photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Synapse staff update winners photos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()))
  WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Synapse staff upload winners photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));
COMMIT;

-- ROLLBACK: recreate the former staff policies.
BEGIN;
DROP POLICY IF EXISTS "Synapse staff can delete public images" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff can upload public images" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff delete winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff update winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff upload winners photos" ON storage.objects;
CREATE POLICY "Synapse staff can delete public images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'Image' AND private.is_synapse_staff());
CREATE POLICY "Synapse staff can upload public images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'Image' AND private.is_synapse_staff());
CREATE POLICY "Synapse staff delete winners photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_staff()));
CREATE POLICY "Synapse staff update winners photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_staff())) WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_staff()));
CREATE POLICY "Synapse staff upload winners photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_staff()));
COMMIT;
