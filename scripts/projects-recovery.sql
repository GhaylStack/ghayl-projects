-- psql -X -qAt -v ON_ERROR_STOP=1 -f scripts/projects-recovery.sql
-- Bounded synthetic fixture only. Writes no database objects.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL DateStyle = 'ISO, YMD';
SET LOCAL bytea_output = 'hex';
SELECT string_agg(format(
  $q$SELECT %L AS name, jsonb_build_object('count', count(*), 'sha256',
    encode(sha256(convert_to(coalesce(string_agg(to_jsonb(r)::text, chr(10)
      ORDER BY to_jsonb(r)::text COLLATE "C"), ''), 'UTF8')), 'hex')) AS evidence
    FROM %I.%I r$q$, schemaname||'.'||tablename, schemaname, tablename),
  ' UNION ALL ' ORDER BY schemaname, tablename) AS parts
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog','information_schema')
  AND schemaname !~ '^pg_(toast|temp)'
\gset
SELECT jsonb_object_agg(name, evidence) FROM (:parts) AS rows;
COMMIT;
